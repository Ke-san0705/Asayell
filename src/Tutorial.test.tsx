// @vitest-environment jsdom
import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { App } from './App'
import { LocalStorageRepository } from './repository'
import { matchRoute } from './routes'

let container: HTMLDivElement
let root: ReturnType<typeof createRoot>

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: { configurable: true, value(this: HTMLDialogElement) { this.open = true } },
    close: { configurable: true, value(this: HTMLDialogElement) { this.open = false } },
  })
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
})

afterEach(() => {
  act(() => root.unmount())
  container.remove()
  localStorage.clear()
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'showModal')
  Reflect.deleteProperty(HTMLDialogElement.prototype, 'close')
  vi.unstubAllGlobals()
})

async function open(path: string) {
  const router = createMemoryRouter([{
    path: '*',
    element: <App route={matchRoute(path, '/')} repository={new LocalStorageRepository()} />,
  }])
  await act(async () => root.render(<RouterProvider key={path} router={router} />))
}

function click(label: string) {
  const button = [...container.querySelectorAll('button')].find((item) => item.textContent === label)
  expect(button).toBeDefined()
  act(() => button!.click())
}

it.each(['/s/token', '/o/token'])('does not interrupt direct visits to %s', async (path) => {
  await open(path)
  expect(container.querySelector('dialog')).toBeNull()
  await open('/')
  expect(container.querySelector('dialog[open]')?.querySelector('h2')?.textContent).toBe('ようこそ')
})

it.each(['スキップ', 'はじめる'])('remembers closing with %s and allows replay', async (label) => {
  await open('/')
  expect(container.querySelector('dialog[open]')?.querySelector('h2')?.textContent).toBe('ようこそ')
  if (label === 'はじめる') {
    for (const title of ['名前を決めよう', '夢・目標を登録する', '応援リンクを共有する', '翌朝、エールを読む']) {
      click('つぎへ')
      expect(container.querySelector('dialog h2')?.textContent).toBe(title)
    }
  }
  click(label)
  expect(container.querySelector('dialog')).toBeNull()
  await open('/me')
  await open('/')
  expect(container.querySelector('dialog')).toBeNull()
  await open('/me')
  click('使い方をもう一度見る')
  expect(container.querySelector('dialog[open]')?.querySelector('h2')?.textContent).toBe('ようこそ')
  click('スキップ')
  await open('/')
  expect(container.querySelector('dialog')).toBeNull()
})

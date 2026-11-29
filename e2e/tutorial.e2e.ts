import { expect, test } from '@playwright/test'
import { createSupabaseFixture } from './supabaseFixture'

test('finishes all five tutorial slides and can replay from profile', async ({ context, page }, testInfo) => {
  if (testInfo.project.name === 'supabase') await createSupabaseFixture().install(context)

  const tutorial = page.getByRole('dialog')
  for (const route of ['s', 'o']) {
    await page.goto(`/Asayell/${route}/unknown`)
    await expect(page.locator('h1')).toBeVisible()
    await expect(tutorial).toHaveCount(0)
  }

  await page.goto('/Asayell/')
  await expect(tutorial.getByRole('heading', { name: 'ようこそ' })).toBeVisible()
  const slide = tutorial.locator('.tutorial-slide')

  for (const [start, end, position] of [[220, 60, 2], [60, 220, 1]]) {
    await slide.evaluate((target, { start, end }) => {
      const first = new Touch({ identifier: 1, target, clientX: start, clientY: 80 })
      const last = new Touch({ identifier: 1, target, clientX: end, clientY: 80 })
      target.dispatchEvent(new TouchEvent('touchstart', { bubbles: true, touches: [first] }))
      target.dispatchEvent(new TouchEvent('touchend', { bubbles: true, changedTouches: [last] }))
    }, { start, end })
    await expect(tutorial.getByRole('img', { name: `5枚中${position}枚目` })).toBeVisible()
  }

  const slides = [
    ['ようこそ'],
    ['名前を決めよう', /プロフィールでアカウント名を設定/],
    ['夢・目標を登録する', 'すぐに試したいときは、起床時刻を1分後に設定すると、すぐエールが読めます'],
    ['応援リンクを共有する', 'みんなの夢に公開すると、他の人からも応援が届きます'],
    ['翌朝、エールを読む', /アンケートは任意/],
  ] as const
  for (const [index, [heading, text]] of slides.entries()) {
    await expect(tutorial.getByRole('heading', { name: heading })).toBeVisible()
    await expect(tutorial.getByRole('img', { name: `5枚中${index + 1}枚目` })).toBeVisible()
    if (text) await expect(tutorial.getByText(text)).toBeVisible()
    await tutorial.getByRole('button', { name: index === slides.length - 1 ? 'はじめる' : 'つぎへ' }).click()
  }
  await expect(tutorial).toHaveCount(0)
  await expect(page.getByLabel('夢・目標・楽しみ')).toBeVisible()
  await page.reload()
  await expect(page.getByRole('heading', { name: '目標登録' })).toBeVisible()
  await expect(tutorial).toHaveCount(0)

  await page.goto('/Asayell/me')
  const replay = page.getByRole('button', { name: '使い方をもう一度見る' })
  await replay.click()
  await expect(tutorial.getByRole('heading', { name: 'ようこそ' })).toBeVisible()
  await tutorial.getByRole('button', { name: 'スキップ' }).click()
  await expect(replay).toBeFocused()
})

test('skipping the first tutorial keeps it closed on return visits', async ({ context, page }, testInfo) => {
  if (testInfo.project.name === 'supabase') await createSupabaseFixture().install(context)

  await page.goto('/Asayell/')
  const tutorial = page.getByRole('dialog')
  await tutorial.getByRole('button', { name: 'スキップ' }).click()
  await page.reload()
  await expect(page.getByRole('heading', { name: '目標登録' })).toBeVisible()
  await expect(tutorial).toHaveCount(0)
})

import { expect, test } from '@playwright/test'
import { createSupabaseFixture } from './supabaseFixture'

test('opens only on the first registration visit and can be replayed from profile', async ({ context, page }, testInfo) => {
  test.skip(testInfo.project.name === 'pages', 'Uses the local app or the RPC fixture.')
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

  await tutorial.getByRole('button', { name: 'スキップ' }).click()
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

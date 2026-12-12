import { expect, test } from '@playwright/test'

// 画面全体の 2 本指の 拡大は させない（別の アプリから 戻ると 拡大が 残る iPad の くせが あるため）。
// 地図の 中の 拡大・移動は 地図が 自分で あつかうので、そのまま 使える。

test('画面の 設定で 拡大を させない', async ({ page }) => {
  await page.goto('/')
  const content = await page.locator('meta[name="viewport"]').getAttribute('content')
  expect(content).toContain('maximum-scale=1')
  expect(content).toContain('user-scalable=no')
})

test('画面全体は 2 本指で 拡大しない（たて・よこの スクロールだけ）', async ({ page }) => {
  await page.goto('/')
  const touchAction = await page.evaluate(() => getComputedStyle(document.documentElement).touchAction)
  expect(touchAction).toBe('pan-x pan-y')
})

test('Safari の 2 本指の 動き（gesture）は 止める', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByTestId('start-button')).toBeVisible()
  const prevented = await page.evaluate(() =>
    ['gesturestart', 'gesturechange'].map((type) => {
      const e = new Event(type, { cancelable: true, bubbles: true })
      document.body.dispatchEvent(e)
      return e.defaultPrevented
    }),
  )
  expect(prevented).toEqual([true, true])
})

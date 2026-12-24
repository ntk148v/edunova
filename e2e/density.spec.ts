import { expect, test } from '@playwright/test'
import { button } from './hand-fixture'

test.use({ deviceScaleFactor: 2, reducedMotion: 'reduce' })

test('the older welcome uses the original painting and all seven games draw at 2x', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'Touch and rotation are covered separately')
  test.setTimeout(90000)
  await page.setViewportSize({ width: 1440, height: 960 })
  await page.goto('./')
  const hero = page.locator('.welcome-friends img')
  await expect(hero).toHaveJSProperty('naturalWidth', 1312)
  await button(page, '6–8 tuổi').click()
  await expect(hero).toHaveJSProperty('naturalWidth', 1254)
  await button(page, 'Chơi ngay').click()
  for (const id of ['silk', 'scale', 'frog', 'detective', 'rail', 'words', 'garden']) {
    await page.locator(`[data-toy="${id}"]`).click()
    await expect(button(page, 'Thử thách')).toBeVisible()
    await expect(page.locator('canvas')).toHaveJSProperty('width', 2400)
    await expect(page.locator('canvas')).toHaveJSProperty('height', 1440)
    await button(page, 'Thoát').click()
  }
  await button(page, 'Quay lại').click()
  await button(page, '3–5 tuổi').click()
  await button(page, 'Chơi ngay').click()
  await button(page, 'Bữa tiệc thỏ con').click()
  await expect(button(page, 'Thử thách')).toBeVisible()
  await expect(page.locator('canvas')).toHaveJSProperty('width', 1200)
})

test('pixel density and rotation keep the same tiles, progress and hit targets', async ({ page, hasTouch }) => {
  await page.goto('./?ky-su')
  await button(page, 'Thử thách').click()
  const board = page.locator('canvas')
  const hit = async (x: number, y: number) => {
    const box = (await board.boundingBox())!
    const px = box.x + box.width * x
    const py = box.y + box.height * y
    if (hasTouch) await page.touchscreen.tap(px, py)
    else await page.mouse.click(px, py)
  }
  await hit(0.5, 182 / 720)
  await expect(page.getByRole('status')).toContainText('Đã xoay 1 lần')
  for (const [width, height] of [[390, 844], [820, 1180], [1200, 1600], [1440, 960]] as const) {
    await page.setViewportSize({ width, height })
    await expect.poll(() => board.evaluate(el => {
      const canvas = el as HTMLCanvasElement
      const expectedHeight = innerWidth > innerHeight ? 720 : 1500
      const need = Math.max(1200, canvas.getBoundingClientRect().width * devicePixelRatio)
      return canvas.width * expectedHeight === canvas.height * 1200 &&
        canvas.width * canvas.height <= 4_000_000 &&
        canvas.width <= 2400 && canvas.width >= Math.min(need, expectedHeight === 720 ? 2400 : 1780) &&
        canvas.width < need + 20
    })).toBe(true)
    await expect(page.getByRole('status')).toContainText('Đã xoay 1 lần')
  }
  await hit(880 / 1200, 631 / 720)
  await expect(button(page, 'Màn tiếp')).toBeVisible()
})

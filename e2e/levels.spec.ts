import { expect, test } from '@playwright/test'
import { button, choose, enableHere, point, prepare } from './hand-fixture'

test('the six choices fit around the centre, and Escape returns to the opener', async ({ page }) => {
  await page.goto('./')
  await choose(page, 'Cây cầu sắc màu')
  const opener = button(page, 'Chọn màn')
  await opener.click()
  const dialog = page.getByRole('dialog', { name: 'Chọn màn' })
  await expect(dialog.getByRole('button')).toHaveCount(7)
  await expect(button(page, 'Màn 1')).toBeFocused()
  for (const [width, height] of [[568, 320], [320, 568], [1280, 800]] as const) {
    await page.setViewportSize({ width, height })
    const issues = await dialog.evaluate(sheet => {
      const buttons = Array.from(sheet.querySelectorAll('button'))
      const rects = buttons.map(button => button.getBoundingClientRect())
      return buttons.filter((_, i) => {
        const r = rects[i]!
        return r.width < 44 || r.height < 44 || r.left < 0 || r.top < 0 ||
          r.right > innerWidth || r.bottom > innerHeight ||
          (r.left <= innerWidth / 2 && r.right >= innerWidth / 2 && r.top <= innerHeight / 2 && r.bottom >= innerHeight / 2) ||
          rects.some((s, j) => i !== j && s.left < r.right && s.right > r.left && s.top < r.bottom && s.bottom > r.top)
      }).map(b => b.getAttribute('aria-label'))
    })
    expect(issues, `${width}×${height}`).toEqual([])
  }
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await expect(opener).toBeFocused()
  await expect(button(page, 'Thử thách')).toBeVisible()
})

test('a hand can open the picker, rest at the centre and choose the mirror bridge', async ({ page, hasTouch }) => {
  test.skip(hasTouch || !!process.env.PREVIEW_BASE, 'Synthetic detector uses the dev server on laptop')
  await prepare(page)
  await choose(page, 'Cây cầu sắc màu')
  await enableHere(page)
  await point(page, 'html')
  await expect(button(page, 'Tạm dừng')).toBeEnabled()
  await point(page, '[data-hand=levels]')
  await expect(page.getByRole('dialog')).toBeVisible()
  await point(page, 'html')
  await page.waitForTimeout(800)
  await expect(page.getByRole('dialog')).toBeVisible()
  await point(page, '[data-hand=level-6]')
  await expect(page.locator('h1')).toContainText('Màn 6/6')
  await expect(button(page, 'Chọn màn')).toHaveCount(0)
})

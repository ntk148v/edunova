import { test, expect } from '@playwright/test'

test('a failed scene download offers a way back and can recover', async ({ page }) => {
  await page.goto('./?toybox')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const module = /\/(?:phaser(?:-[\w-]+)?\.js|picnic\/scene\.ts)(?:\?.*)?$/
  await page.route(module, route => route.abort())
  await button('Chơi ngay').click()
  await expect(page.getByRole('status')).toContainText('Không tải được')
  await expect(page.getByRole('button', { name: 'Tải lại trang' })).toBeVisible()
  await page.unroute(module)
  await button('Tải lại trang').click()
  await expect(button('Hộp đồ chơi')).toBeVisible()
  await button('Chơi ngay').click()
  await expect(page.getByRole('status')).toContainText('Giỏ còn 1 củ', { timeout: 15000 })
})

test('shows loading feedback during a delayed game import and lets the player exit', async ({ page }) => {
  await page.goto('./')
  let release!: () => void
  const wait = new Promise<void>(resolve => { release = resolve })
  await page.route(/\/(?:phaser(?:-[\w-]+)?\.js|picnic\/scene\.ts)(?:\?.*)?$/, async route => {
    await wait
    await route.continue()
  })
  try {
    await page.getByRole('button', { name: 'Chơi ngay' }).click()
    await expect(page.getByRole('progressbar', { name: 'Đang tải trò chơi' })).toBeVisible()
    await page.getByRole('button', { name: 'Thoát' }).click()
    await expect(page.getByRole('button', { name: 'Chơi ngay' })).toBeVisible()
    await expect(page.locator('canvas')).toHaveCount(0)
  } finally {
    release()
  }
})

import { monitorBuild } from './static-fixture'
import { expect, test } from '@playwright/test'

// Serve the real build, including model, wasm and local recordings. No webcam access.
test('cold load, replay and local camera inference', async ({ page, baseURL }) => {
  test.skip(!process.env.PREVIEW_BASE, 'Requires a static Vite build')
  test.setTimeout(65_000)
  const { failures, urls } = await monitorBuild(page, baseURL!)
  await page.goto('./')
  const play = page.getByRole('button', { name: 'Chơi ngay' })
  await expect(play).toBeVisible()
  await page.reload()
  await play.click()
  await page.getByRole('button', { name: 'Bữa tiệc thỏ con' }).click()
  await expect(page.getByRole('status')).toContainText('Giỏ còn 1 củ', { timeout: 15000 })
  // Thoát returns to the map, which offers the camera but never starts it alone.
  await page.getByRole('button', { name: 'Thoát' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Hộp đồ chơi' })).toBeVisible()
  await expect(page.locator('html')).not.toHaveAttribute('data-video', 'live')
  expect(urls.some(path => path.includes('/vision/'))).toBe(false)
  expect(urls.some(path => path.endsWith('/demo.wav'))).toBe(true)
  expect(urls.some(path => path.endsWith('.woff2'))).toBe(true)
  expect(failures).toEqual([])

  await page.getByRole('button', { name: 'Bật camera', exact: true }).click()
  await expect(page.locator('html')).not.toHaveAttribute('data-video', 'live')
  await page.getByRole('dialog').getByRole('button', { name: 'Bật camera', exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('data-video', 'live')
  await expect.poll(() => urls.some(u => u.endsWith('.task')), { timeout: 20000 }).toBe(true)
  await expect.poll(() => urls.some(u => u.endsWith('.wasm')), { timeout: 20000 }).toBe(true)
  await expect(page.getByRole('button', { name: 'Tắt camera', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Tắt camera', exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('data-video', 'ended')
  expect(failures).toEqual([])
})

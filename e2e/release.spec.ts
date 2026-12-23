import { expect, test } from '@playwright/test'
import { monitorBuild } from './static-fixture'

test('cold boot and privacy across all five games', async ({ page, baseURL }) => {
  test.skip(!process.env.PREVIEW_BASE, 'Requires a static build')
  test.setTimeout(85_000)
  const { failures, urls } = await monitorBuild(page, baseURL!)
  if (process.env.BLOCK_WASM === '1') {
    await page.route('**/*.wasm', route => route.abort())
  }
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const click = (name: string) => button(name).click()
  const map = () => expect(page.getByRole('heading', { level: 1, name: 'Hộp đồ chơi' })).toBeVisible()
  await page.goto('./?toybox')
  await click('Chơi ngay')
  await click('Bữa tiệc thỏ con')
  await expect(page.getByRole('status')).toContainText('Giỏ còn 1 củ', { timeout: 15000 })
  await click('Thoát')
  await map()
  for (const [game, prompt] of [
    ['Cây cầu sắc màu', 'lát tiếp cây cầu'],
    ['Dàn nhạc tí hon', 'gõ lại theo thứ tự'],
  ] as const) {
    await click(game)
    await click('Thử thách')
    await expect(page.getByRole('heading', { level: 1 })).toContainText(prompt)
    await click('Thoát')
    await map()
  }
  await click('Bong bóng sắc màu')
  await click('Thử thách')
  await expect(page.getByRole('status')).toContainText('Còn 3 quả')
  expect(urls.filter(path => path.includes('/vision/'))).toEqual([])

  async function start() {
    await click('Bật camera')
    await page.getByRole('dialog').getByRole('button', { name: 'Bật camera' }).click()
    await expect(page.locator('html')).toHaveAttribute('data-video', 'live')
    await expect(button('Tắt camera')).toBeVisible({ timeout: 20000 })
  }
  const stopped = () => expect(page.locator('html')).toHaveAttribute('data-video', 'ended')
  await start()
  await click('Thoát')
  await stopped()
  await map()
  await click('Ngôi nhà hình khối')
  await click('Thử thách')
  await expect(page.getByRole('status')).toContainText('hình tròn')
  await start()
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { value: true, configurable: true })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await stopped()
  await page.reload()
  await expect(button('Chơi ngay')).toBeVisible()
  await expect(page.locator('html')).not.toHaveAttribute('data-video', 'live')
  expect(await page.evaluate(() => [Object.keys(localStorage), Object.keys(sessionStorage)])).toEqual([[], []])
  expect(urls.some(path => path.endsWith('.wasm'))).toBe(true)
  expect(urls.some(path => path.endsWith('.task'))).toBe(true)
  expect(failures).toEqual([])
})

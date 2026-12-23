import { test, expect, type Page } from '@playwright/test'
import { enable, prepare } from './hand-fixture'

const gameModule = /\/(?:phaser(?:-[\w-]+)?\.js|(?:picnic|bubbles|house)\/scene\.ts)(?:\?.*)?$/

const saved = (page: Page) => page.evaluate(() =>
  JSON.parse(localStorage.getItem('edunova.v1') ?? '{}').results ?? [])

// Hold the game modules until released, then wait until every held request has finished.
// A late game can mount into a detached element, so keep every canvas the page creates.
// Phaser makes feature-test canvases on import; only the game canvas gets a label.
type Created = { created: HTMLCanvasElement[] }
async function stall(page: Page) {
  await page.evaluate(() => {
    const create = document.createElement.bind(document)
    const created: HTMLCanvasElement[] = []
    Object.assign(window, { created })
    document.createElement = ((name: string, options?: ElementCreationOptions) => {
      const element = create(name, options)
      if (element instanceof HTMLCanvasElement) created.push(element)
      return element
    }) as typeof document.createElement
  })
  let release!: () => void
  const wait = new Promise<void>(resolve => { release = resolve })
  let held = 0
  let finished = 0
  page.on('requestfinished', request => { if (gameModule.test(request.url())) finished++ })
  await page.route(gameModule, async route => {
    held++
    await wait
    await route.continue()
  })
  return {
    release,
    async settle() {
      release()
      await expect.poll(() => held > 0 && finished === held).toBe(true)
      // Give a late import time to evaluate and try to mount.
      await page.waitForTimeout(1000)
    },
    mounted: () => page.evaluate(() =>
      (window as unknown as Created).created.filter(canvas => canvas.hasAttribute('aria-label')).length),
  }
}

test('a failed scene download offers a way back and can recover', async ({ page }) => {
  await page.goto('./?toybox')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  await page.route(gameModule, route => route.abort())
  await button('Chơi ngay').click()
  await button('Bữa tiệc thỏ con').click()
  await expect(page.getByRole('status')).toContainText('Không tải được')
  await expect(page.getByRole('button', { name: 'Tải lại trang' })).toBeVisible()
  await page.unroute(gameModule)
  await button('Tải lại trang').click()
  await expect(page.getByRole('heading', { level: 1, name: 'Chơi cùng Bông' })).toBeVisible()
  await button('Chơi ngay').click()
  await button('Bữa tiệc thỏ con').click()
  await expect(page.getByRole('status')).toContainText('Giỏ còn 1 củ', { timeout: 15000 })
})

test('shows loading feedback during a delayed game import and lets the player exit', async ({ page }) => {
  await page.goto('./')
  const gate = await stall(page)
  const map = page.getByRole('heading', { level: 1, name: 'Hộp đồ chơi' })
  try {
    await page.getByRole('button', { name: 'Chơi ngay' }).click()
    await page.getByRole('button', { name: 'Bữa tiệc thỏ con' }).click()
    await expect(page.getByRole('progressbar', { name: 'Đang tải trò chơi' })).toBeVisible()
    await page.getByRole('button', { name: 'Thoát' }).click()
    await expect(map).toBeVisible()
    await gate.settle()
    await expect(page.locator('canvas')).toHaveCount(0)
    expect(await gate.mounted()).toBe(0)
    await expect(map).toBeVisible()
    expect(await saved(page)).toEqual([])
  } finally {
    gate.release()
  }
})

test('a load stalled for 45 seconds fails once and ignores the late scene', async ({ page }) => {
  await page.goto('./')
  const gate = await stall(page)
  const status = page.getByRole('status')
  const loading = page.getByRole('progressbar', { name: 'Đang tải trò chơi' })
  try {
    // Pause the fake clock so real time on a slow runner cannot reach the 45 s timer early.
    await page.clock.install()
    await page.clock.pauseAt(Date.now() + 1_000)
    await page.getByRole('button', { name: 'Chơi ngay' }).click()
    await page.getByRole('button', { name: 'Bữa tiệc thỏ con' }).click()
    await expect(loading).toBeVisible()
    await page.clock.runFor(44_000)
    await expect(loading).toBeVisible()
    await page.clock.runFor(1_000)
    await expect(status).toContainText('Không tải được')
    await gate.settle()
    await page.clock.runFor(5_000)
    await expect(page.locator('canvas')).toHaveCount(0)
    expect(await gate.mounted()).toBe(0)
    await expect(status).toContainText('Không tải được')
    await expect(page.getByRole('button', { name: 'Tải lại trang' })).toBeVisible()
    await page.getByRole('button', { name: 'Thoát' }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Hộp đồ chơi' })).toBeVisible()
    expect(await saved(page)).toEqual([])
  } finally {
    gate.release()
  }
})

test('a failed load releases a running camera and records nothing', async ({ page }) => {
  test.setTimeout(45000)
  await prepare(page)
  await page.route(gameModule, route => route.abort())
  // Turn the camera on in the map, then pick a game that cannot load.
  await enable(page)
  await page.getByRole('button', { name: 'Bong bóng sắc màu' }).click()
  await expect(page.getByRole('status')).toContainText('Không tải được')
  await expect(page.locator('html')).toHaveAttribute('data-video', 'ended')
  await expect(page.getByRole('button', { name: 'Bật camera' })).toBeVisible()
  await page.getByRole('button', { name: 'Thoát' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Hộp đồ chơi' })).toBeVisible()
  expect(await saved(page)).toEqual([])
})

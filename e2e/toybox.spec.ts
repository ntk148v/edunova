import { expect, test, type Page } from '@playwright/test'
import { aim, button, choose, enable, enableHere, point, prepare } from './hand-fixture'

const saved = (page: Page) => page.evaluate(() =>
  JSON.parse(localStorage.getItem('edunova.v1') ?? '{}').results ?? [])

// Hold a hand shape over a board point long enough to count as stable.
async function hand(page: Page, x: number, y: number, pose: 'open' | 'closed') {
  await point(page, 'canvas', x / 1200, y / 720, 1, pose)
  await page.waitForTimeout(250)
}

function playAt(page: Page, touch: boolean) {
  const canvas = page.locator('canvas')
  return async (x: number, y: number) => {
    const rect = (await canvas.boundingBox())!
    const position = { x: x * rect.width / 1200, y: y * rect.height / 720 }
    if (touch) await canvas.tap({ position })
    else await canvas.click({ position })
  }
}

const bubbleTip = 'Giơ ngón trỏ chạm vào bong bóng để làm vỡ nhé!'

test('home opens the map without a camera, ?pilot keeps the picnic alone, free play never scores', async ({ page }) => {
  await page.goto('./?pilot')
  await expect(page.getByRole('heading', { level: 1, name: 'Bữa tiệc thỏ con' })).toBeVisible()
  await expect(button(page, 'Chơi ngay')).toBeVisible()
  await expect(button(page, 'Hộp đồ chơi')).toHaveCount(0)
  await button(page, 'Phụ huynh').click()
  await expect(page.getByRole('heading', { name: 'Bữa tiệc thỏ con' })).toBeVisible()
  await expect(page.getByText('Chưa chơi')).toHaveCount(3)
  // The old ?toybox link shows the same home as the plain page: one way in, no separate toy box button.
  for (const path of ['./?toybox', './']) {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1, name: 'Chơi cùng Bông' })).toBeVisible()
    await expect(button(page, 'Chơi ngay')).toBeVisible()
    await expect(button(page, 'Chơi cùng Bông')).toBeVisible()
    await expect(button(page, 'Hộp đồ chơi')).toHaveCount(0)
    await expect(page.getByRole('button', { name: /camera/i })).toHaveCount(0)
    await button(page, 'Phụ huynh').click()
    await expect(page.getByRole('heading', { name: 'Hoạt động của bé' })).toBeVisible()
    await expect(page.getByText('Chưa chơi')).toHaveCount(7)
    await button(page, 'Quay lại').click()
  }
  // Chơi ngay and Bông both open the map. It offers the camera for hands-free choosing, and a way home.
  for (const name of ['Chơi ngay', 'Chơi cùng Bông']) {
    await button(page, name).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Hộp đồ chơi' })).toBeVisible()
    await expect(page.locator('.toy-chest button')).toHaveCount(5)
    await expect(button(page, 'Bật camera')).toBeVisible()
    await button(page, 'Quay lại').click()
    await expect(button(page, 'Chơi ngay')).toBeVisible()
  }
  // Thoát goes straight back to the map. The family tips wait in the parent corner instead.
  const tips = [['Bong bóng sắc màu', 'Vỗ tay cùng con'], ['Ngôi nhà hình khối', 'Tìm hình tròn trong phòng']] as const
  await button(page, 'Chơi ngay').click()
  for (const [name, tip] of tips) {
    await button(page, name).click()
    await expect(button(page, 'Thử thách')).toBeVisible({ timeout: 12000 })
    await expect(page.locator('canvas')).toHaveAttribute('aria-label', name)
    await button(page, 'Thoát').click()
    await expect(page.getByRole('heading', { level: 1, name: 'Hộp đồ chơi' })).toBeVisible()
    await expect(page.getByText(tip)).toHaveCount(0)
    await expect(button(page, 'Đóng gợi ý')).toHaveCount(0)
    expect(await saved(page)).toEqual([])
  }
  await button(page, 'Quay lại').click()
  await button(page, 'Phụ huynh').click()
  for (const [, tip] of tips) await expect(page.getByText(tip)).toBeVisible()
})

test('count two distinct bubbles and confirm, then try another layout', async ({ page, hasTouch }) => {
  await page.goto('./')
  const hit = playAt(page, hasTouch)
  const status = page.getByRole('status')
  await choose(page, 'Bong bóng sắc màu')
  await expect(status).toContainText('Chơi tự do', {timeout: 12000})
  // The fingertip hint appears only while the camera is on.
  await expect(page.getByText(bubbleTip)).toHaveCount(0)
  await hit(190, 260)
  await expect(status).toContainText('vỡ 1 quả')
  await button(page, 'Thử thách').click()
  await hit(270, 320)
  await hit(270, 320)
  await hit(1050, 590)
  await expect(status).toContainText('vỡ 1 quả')
  await hit(600, 260)
  await hit(930, 320)
  await hit(1050, 590)
  await expect(status).toContainText('vỡ 0 quả')
  await hit(270, 320)
  await hit(600, 260)
  expect(await saved(page)).toEqual([])
  await hit(1050, 590)
  await expect(button(page, 'Màn tiếp')).toBeVisible()
  expect(await saved(page)).toEqual([{game:'bubbles', task:'count', skill:'counting', outcome:'independent'}])
  await button(page, 'Màn tiếp').click()
  await expect(page.locator('h1')).toContainText('Màn 2/6')
  await expect(status).toContainText('Còn 4 quả')
})

test('hand selects a toy, pops bubbles only with the fingertip and rings the bell', async ({ page, hasTouch }) => {
  test.skip(hasTouch || !!process.env.PREVIEW_BASE, 'Synthetic detector uses the dev server on laptop')
  await prepare(page)
  await enable(page)
  await point(page, 'html')
  await expect(button(page, 'Tạm dừng')).toBeEnabled()
  await point(page, '[data-hand=bubbles]')
  const status = page.getByRole('status')
  await expect(status).toContainText('Chơi tự do', { timeout: 12000 })
  await expect(page.getByText(bubbleTip)).toBeVisible()
  // In free play a fingertip that stays still pops once, even if a bubble comes back under it.
  await aim(page, 'canvas', 190 / 1200, 260 / 720, { x: 230 / 1200, y: 470 / 720 })
  await expect(status).toContainText('vỡ 1 quả')
  await page.waitForTimeout(1200)
  await expect(status).not.toContainText('vỡ 2 quả')
  // Buttons keep the 650 ms palm hold.
  await point(page, '[data-hand=next]')
  await expect(status).toContainText('Còn 3 quả')
  // An open palm resting on a bubble never pops it.
  await point(page, 'canvas', 270 / 1200, 320 / 720)
  await page.waitForTimeout(1000)
  await expect(status).toContainText('Còn 3 quả')
  // The fingertip aims, not the palm: palm on a bubble with the tip on empty sky pops nothing.
  await aim(page, 'canvas', 440 / 1200, 140 / 720, { x: 600 / 1200, y: 260 / 720 })
  await page.waitForTimeout(600)
  await expect(status).toContainText('Còn 3 quả')
  // Tip on a bubble with the palm on empty grass pops it without a hold.
  await aim(page, 'canvas', 270 / 1200, 320 / 720, { x: 330 / 1200, y: 520 / 720 })
  await expect(status).toContainText('Còn 2 quả', { timeout: 500 })
  await aim(page, 'canvas', 600 / 1200, 260 / 720, { x: 640 / 1200, y: 460 / 720 })
  await expect(status).toContainText('Còn 1 quả')
  // The bell keeps the palm hold.
  await point(page, 'canvas', 1050 / 1200, 590 / 720)
  await expect(button(page, 'Màn tiếp')).toBeVisible()
  expect(await saved(page)).toEqual([{game:'bubbles', task:'count', skill:'counting', outcome:'independent'}])
  await button(page, 'Thoát').click()
  await expect(page.locator('html')).toHaveAttribute('data-video', 'ended')
  await expect(page.getByRole('heading', { level: 1, name: 'Hộp đồ chơi' })).toBeVisible()
  await expect(button(page, 'Bật camera')).toBeVisible()
})

test('move blocks freely, reject the same-colour square, then fit a circle and a square', async ({ page, hasTouch }) => {
  await page.goto('./')
  const hit = playAt(page, hasTouch)
  const status = page.getByRole('status')
  await choose(page, 'Ngôi nhà hình khối')
  await expect(status).toContainText('Chơi tự do', { timeout: 12000 })
  await hit(120, 470)
  await hit(350, 230)
  await hit(350, 230)
  await expect(status).toContainText('Đang cầm khối tròn')
  await hit(210, 150)
  await button(page, 'Thử thách').click()
  await hit(320, 600)
  await hit(840, 460)
  await expect(status).toContainText('vuông chưa vừa')
  expect(await saved(page)).toEqual([])
  await hit(150, 540)
  await hit(840, 460)
  await expect(button(page, 'Màn tiếp')).toBeVisible()
  await button(page, 'Màn tiếp').click()
  await expect(page.locator('h1')).toContainText('Màn 2/6')
  await hit(400, 490)
  await hit(840, 460)
  await expect(button(page, 'Màn tiếp')).toBeVisible()
  expect(await saved(page)).toEqual([{game:'house', task:'circle', skill:'shape-matching', outcome:'independent'}])
  await button(page, 'Thoát').click()
  await button(page, 'Quay lại').click()
  await button(page, 'Phụ huynh').click()
  await expect(page.getByText('Tự làm', { exact: true })).toHaveCount(1)
  await expect(page.getByText('Chưa chơi')).toHaveCount(6)
})

test('a single hand picks up with a fist, carries past targets and fits the circle', async ({ page, hasTouch }) => {
  test.skip(hasTouch || !!process.env.PREVIEW_BASE, 'Synthetic detector uses the dev server on laptop')
  await prepare(page)
  await choose(page, 'Ngôi nhà hình khối')
  await button(page, 'Thử thách').click()
  await enableHere(page)
  await point(page, 'html')
  await expect(button(page, 'Tạm dừng')).toBeEnabled()
  const status = page.getByRole('status')
  await hand(page, 150, 540, 'open')
  await hand(page, 150, 540, 'closed')
  await expect(status).toContainText('Đang cầm khối tròn')
  // A fist carries across a large target for longer than the hold interval without dropping.
  for (const x of [300, 380, 460, 540, 620, 700]) {
    await point(page, 'canvas', x / 1200, 490 / 720, 1, 'closed')
    await page.waitForTimeout(180)
  }
  await expect(status).toContainText('Đang cầm khối tròn')
  await hand(page, 840, 460, 'closed')
  await hand(page, 840, 460, 'open')
  await expect(button(page, 'Màn tiếp')).toBeVisible()
  expect(await saved(page)).toEqual([{game:'house', task:'circle', skill:'shape-matching', outcome:'independent'}])
})

test('an interrupted challenge can finish without changing previous results', async ({ page, hasTouch }) => {
  test.skip(hasTouch || !!process.env.PREVIEW_BASE, 'Synthetic detector uses the dev server on laptop')
  await prepare(page)
  const click = (name: string) => button(page, name).click()
  await choose(page, 'Bong bóng sắc màu')
  await click('Thử thách')
  await enableHere(page)
  await point(page, 'html')
  await expect(button(page, 'Tạm dừng')).toBeEnabled()
  // The challenge keeps its own prompt. The camera dialog already taught the gesture.
  await expect(page.getByText(bubbleTip)).toHaveCount(0)
  await aim(page, 'canvas', 270 / 1200, 320 / 720, { x: 330 / 1200, y: 520 / 720 })
  await expect(page.getByRole('status')).toContainText('Còn 2 quả')
  await click('Tắt camera')
  await expect(page.getByText(bubbleTip)).toHaveCount(0)
  const hit = playAt(page, false)
  await hit(600, 260)
  await hit(1050, 590)
  await expect(button(page, 'Chơi lại')).toBeVisible()
  expect(await saved(page)).toEqual([])
})

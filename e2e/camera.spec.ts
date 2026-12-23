import { expect, test, type Page } from '@playwright/test'
import { button, choose, enable, point, prepare } from './hand-fixture'

test('resume with touch without scoring interruption', async ({ page, hasTouch }) => {
  test.setTimeout(45000)
  await prepare(page)
  if (hasTouch) {
    await button(page, 'Phụ huynh').click()
    await page.getByRole('checkbox', { name: 'Chế độ gia đình' }).check()
    await button(page, 'Quay lại').click()
  }
  await enable(page, 'dwell')
  const center = () => point(page, 'html')
  const board = (x: number, y: number, hands = 1) => point(page, 'canvas', x / 1200, y / 720, hands)
  const status = page.getByRole('status')
  const guide = page.getByText(/một tay vào giữa/i)
  await expect(guide).toBeVisible()
  await center()
  await expect(guide).toBeHidden()
  const intro = page.waitForRequest('**/common/intro.wav')
  await point(page, '[data-hand=nova]')
  await intro
  await point(page, '[data-hand=bong]')
  await expect(status).toContainText('Giỏ còn 1 củ', { timeout: 12000 })
  await board(132, 565)
  await expect(status).toContainText('Đang cầm')
  await board(600, 533)
  await expect(status).toContainText('Đĩa 1 có 1 củ')
  await board(1068, 610)
  await expect(button(page, 'Chơi tiếp')).toBeVisible()
  await point(page, '[data-hand=next]')
  await expect(status).toContainText('Giỏ còn 2 củ')
  await board(96, 565)
  await expect(status).toContainText('Đang cầm')
  await board(360, 533)
  await expect(status).toContainText('Đĩa 1 có 1 củ')
  await board(132, 565)
  await expect(status).toContainText('Đang cầm')
  await board(840, 533)
  await expect.poll(async () => Number(await page.getByRole('progressbar').getAttribute('aria-valuenow'))).toBeGreaterThan(10)
  await board(840, 533, hasTouch ? 0 : 2)
  await expect(guide).toBeVisible()
  await expect(status).not.toContainText('Đang cầm')
  await board(840, 533)
  await page.waitForTimeout(1000)
  await expect(guide).toBeVisible()
  await button(page, 'Tắt camera').click()
  await expect(page.locator('html')).toHaveAttribute('data-video', 'ended')
  await expect(status).toContainText('Đĩa 1 có 1 củ')
  await expect(status).toContainText('Giỏ còn 1 củ')
  const canvas = page.locator('canvas')
  const rect = (await canvas.boundingBox())!
  for (const [x, y] of [[132, 565], [840, 533], [1068, 610]]) {
    const position = { x: x * rect.width / 1200, y: y * rect.height / 720 }
    if (hasTouch) await canvas.tap({ position })
    else await canvas.click({ position })
  }
  await expect(button(page, 'Chơi tiếp')).toBeVisible()
  await button(page, 'Thoát').click()
  await button(page, 'Phụ huynh').click()
  await expect(page.getByText('Chưa chơi')).toHaveCount(3)
})

test('turn-taking needs reacquisition and a hidden page stays off', async ({ page, hasTouch }) => {
  await prepare(page)
  await enable(page, 'dwell')
  await point(page, 'html')
  const guide = page.getByText(/một tay vào giữa/i)
  await expect(guide).toBeHidden()
  await button(page, 'Tạm dừng').click()
  await expect(guide).toBeVisible()
  await page.waitForTimeout(1000)
  await expect(guide).toBeVisible()
  await point(page, 'html', 0.5, 0.5, 0)
  await page.waitForTimeout(200)
  await point(page, 'html')
  await expect(guide).toBeHidden()
  await page.evaluate(hide => {
    if (hide) {
      Object.defineProperty(document, 'hidden', { configurable: true, value: true })
      document.dispatchEvent(new Event('visibilitychange'))
      Reflect.deleteProperty(document, 'hidden')
      document.dispatchEvent(new Event('visibilitychange'))
    } else window.dispatchEvent(new PageTransitionEvent('pagehide'))
  }, hasTouch)
  await expect(page.locator('html')).toHaveAttribute('data-video', 'ended')
  await expect(button(page, 'Chơi bằng camera')).toBeVisible()
})

test('denied or busy camera explains the cause and returns to ordinary play', async ({ page, hasTouch }) => {
  const name = hasTouch ? 'NotReadableError' : 'NotAllowedError'
  await page.addInitScript(name => {
    navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('Camera', name) }
  }, name)
  await page.goto('./')
  await button(page, 'Chơi bằng camera').click()
  await button(page, 'Bật camera').click()
  await expect(page.getByRole('alert')).toContainText(hasTouch ? 'Camera đang bận' : 'chưa cho dùng camera')
  await button(page, 'Chơi ngay').click()
  await expect(page.locator('canvas')).toBeVisible()
})

async function startGuidedRound(page: Page) {
  await prepare(page)
  await button(page, 'Chơi ngay').click()
  const status = page.getByRole('status')
  await expect(status).toContainText('Giỏ còn 1 củ', { timeout: 12000 })
  await expect(page.locator('html')).not.toHaveAttribute('data-video', 'live')
  const canvas = page.locator('canvas')
  const box = (await canvas.boundingBox())!
  for (const [x, y] of [[132, 565], [600, 533], [1068, 610]]) {
    await canvas.click({ position: { x: x * box.width / 1200, y: y * box.height / 720 } })
  }
  await button(page, 'Chơi tiếp').click()
  await button(page, 'Bật camera').click()
  await choose(page, 'dwell')
  await page.getByRole('dialog').getByRole('button', { name: 'Bật camera' }).click()
  await point(page, 'html')
  await expect(button(page, 'Tạm dừng')).toBeEnabled()
  return status
}

test('leaving after a lost hand or during a paused hint skips assessment', async ({ page, hasTouch }) => {
  const status = await startGuidedRound(page)
  if (hasTouch) {
    await point(page, 'canvas', 96 / 1200, 565 / 720)
    await expect(status).toContainText('Đang cầm')
    await point(page, 'canvas', 0.1, 0.8, 0)
    await expect(status).not.toContainText('Đang cầm')
  } else {
    await point(page, 'canvas', 190 / 1200, 165 / 720)
    await expect(status).toContainText('Nova')
    await button(page, 'Tạm dừng').click()
  }
  await button(page, 'Thoát').click()
  await expect(page.locator('html')).toHaveAttribute('data-video', 'ended')
  await button(page, 'Phụ huynh').click()
  await expect(page.getByText('Chưa chơi')).toHaveCount(3)
})

test('stopping camera tracking with empty hands skips assessment', async ({ page, hasTouch }) => {
  const status = await startGuidedRound(page)
  if (hasTouch) {
    await point(page, 'canvas', 96 / 1200, 565 / 720)
    await expect(status).toContainText('Đang cầm')
    await point(page, 'canvas', 360 / 1200, 533 / 720)
    await expect(status).toContainText('Đĩa 1 có 1 củ')
    await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide')))
    await expect(status).toContainText('Đĩa 1 có 1 củ')
  } else {
    await point(page, 'canvas', 190 / 1200, 165 / 720)
    await expect(status).toContainText('Nova')
    await button(page, 'Tắt camera').click()
  }
  await expect(page.locator('html')).toHaveAttribute('data-video', 'ended')
  await button(page, 'Thoát').click()
  await button(page, 'Phụ huynh').click()
  await expect(page.getByText('Chưa chơi')).toHaveCount(3)
})

test('losing a tracked hand before the first grab skips assessment', async ({ page }) => {
  await startGuidedRound(page)
  await point(page, 'html', 0.5, 0.5, 0)
  await expect(page.getByText(/một tay vào giữa/i)).toBeVisible()
  await button(page, 'Thoát').click()
  await button(page, 'Phụ huynh').click()
  await expect(page.getByText('Chưa chơi')).toHaveCount(3)
})

test('intentional exit while still tracking records an unfinished round', async ({ page }) => {
  const status = await startGuidedRound(page)
  await point(page, 'canvas', 96 / 1200, 565 / 720)
  await expect(status).toContainText('Đang cầm')
  await button(page, 'Thoát').click()
  await expect(page.locator('html')).toHaveAttribute('data-video', 'ended')
  await button(page, 'Phụ huynh').click()
  await expect(page.getByText('Chưa hoàn thành')).toHaveCount(1)
})

test('a stalled or failed detector releases the camera', async ({ page, hasTouch }) => {
  await prepare(page)
  await page.route('**/vision/detector.ts*', route => route.fulfill({
    contentType: 'application/javascript',
    body: hasTouch
      ? 'export const createDetector = async () => ({ detect: () => new Promise(() => {}), close() {} })'
      : 'export const createDetector = async () => { throw new Error("Model missing") }',
  }))
  await button(page, 'Chơi bằng camera').click()
  await button(page, 'Bật camera').click()
  await expect(page.getByRole('alert')).toContainText(hasTouch ? 'Chưa nhận được hình' : 'Không dùng được camera')
  await expect(page.locator('html')).toHaveAttribute('data-video', 'ended')
})

test('frame timing readout appears only when an adult opens the probe', async ({ page }) => {
  const requested: string[] = []
  page.on('request', request => requested.push(request.url()))
  await prepare(page)
  await enable(page, 'dwell')
  await point(page, 'html')
  await expect(page.getByText(/một tay vào giữa/i)).toBeHidden()
  await page.waitForTimeout(1200)
  await expect(page.getByRole('complementary', { name: 'Đo kỹ thuật camera' })).toHaveCount(0)
  expect(requested.some(url => url.includes('/vision/probe'))).toBe(false)

  await prepare(page, './?kiem-tra-camera')
  await enable(page, 'dwell')
  const readout = page.getByRole('complementary', { name: 'Đo kỹ thuật camera' })
  await expect(readout).toContainText('650 ms, tính riêng')
  await expect(readout).toContainText(/Trễ xử lý\d+ \/ \d+ \/ \d+ ms/)
  // The readout must not block hand hit tests underneath it.
  const box = (await readout.boundingBox())!
  const covered = await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.closest('.camera-probe') !== null,
    { x: box.x + box.width / 2, y: box.y + box.height / 2 })
  expect(covered).toBe(false)
  const stored = await page.evaluate(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }))
  expect(stored).not.toMatch(/latency|detectMs|probe/i)
  await button(page, 'Tắt camera').click()
  await expect(page.locator('html')).toHaveAttribute('data-video', 'ended')
  await expect(readout).toContainText('Khung đã xử lý')
})

// Once in view, the center of each named control must receive the pointer, not a notice above it.
async function expectClickable(page: Page, ...names: string[]) {
  for (const name of names) {
    const target = button(page, name)
    await target.scrollIntoViewIfNeeded()
    const box = (await target.boundingBox())!
    const hit = await target.evaluate((element, { x, y }) => element.contains(document.elementFromPoint(x, y)),
      { x: box.x + box.width / 2, y: box.y + box.height / 2 })
    expect(hit, name).toBe(true)
  }
}

for (const size of [{ width: 320, height: 568 }, { width: 768, height: 1024 }]) {
  test(`a slow hand model stays cancellable and retries at ${size.width}px`, async ({ page }) => {
    await page.setViewportSize(size)
    await page.addInitScript(() => Object.assign(window, { stall: true }))
    await prepare(page)
    await page.route('**/vision/detector.ts*', route => route.fulfill({
      contentType: 'application/javascript',
      body: 'export const createDetector = () => window.stall ? new Promise(() => {})'
        + ' : Promise.resolve({ detect: () => window.palms ?? [], close() {} })',
    }))
    await page.clock.install()
    const html = page.locator('html')
    const preparing = page.getByText(/chuẩn bị nhận diện tay… Có thể mất đến 2 phút/i)
    const start = async () => {
      await button(page, 'Chơi bằng camera').click()
      await button(page, 'Bật camera').click()
      await expect(preparing).toBeInViewport({ ratio: 0.95 })
      await expect(html).toHaveAttribute('data-video', 'live')
      await expectClickable(page, 'Hủy bật camera', 'Chơi ngay')
    }

    await start()
    await button(page, 'Hủy bật camera').click()
    await expect(html).toHaveAttribute('data-video', 'ended')
    await expect(page.getByRole('alert')).toHaveCount(0)

    await start()
    await page.clock.fastForward(120_000)
    const alert = page.getByRole('alert')
    await expect(alert).toContainText('nhận diện tay quá 2 phút')
    await expect(alert).toBeInViewport({ ratio: 0.95 })
    await expect(html).toHaveAttribute('data-video', 'ended')
    await expectClickable(page, 'Chơi bằng camera', 'Chơi ngay', 'Thử lại', 'Đóng thông báo')

    await page.evaluate(() => Object.assign(window, { stall: false }))
    await button(page, 'Thử lại').click()
    await expect(page.getByText(/một tay vào giữa/i)).toBeVisible()
    await expect(html).toHaveAttribute('data-video', 'live')
    await button(page, 'Tắt camera').click()
    await expect(html).toHaveAttribute('data-video', 'ended')
  })
}

test('a pending permission waits two minutes and a stalled video only 30 seconds', async ({ page }) => {
  const requested: string[] = []
  page.on('request', request => requested.push(request.url()))
  await prepare(page)
  await page.evaluate(() => {
    const devices = navigator.mediaDevices
    const real = devices.getUserMedia
    devices.getUserMedia = constraints => new Promise(grant => {
      Object.assign(window, { grant: () => grant(real.call(devices, constraints)) })
    })
  })
  await page.clock.install()
  const alert = page.getByRole('alert')
  await button(page, 'Chơi bằng camera').click()
  await button(page, 'Bật camera').click()
  await expect(page.getByText(/cho phép dùng camera/)).toBeVisible()
  await page.waitForFunction(() => 'grant' in window)
  await page.clock.fastForward(30_000)
  await expect(page.getByText(/cho phép dùng camera/)).toBeVisible()
  await expect(alert).toHaveCount(0)
  await page.clock.fastForward(90_000)
  await expect(alert).toContainText('Camera chưa được mở')
  await page.evaluate(() => (window as unknown as { grant(): void }).grant())
  await expect(page.locator('html')).toHaveAttribute('data-video', 'ended')

  // A granted stream whose video never starts fails after 30 seconds without loading the model.
  await page.evaluate(() => {
    Reflect.deleteProperty(window, 'grant')
    HTMLMediaElement.prototype.play = () => new Promise(() => {})
  })
  await button(page, 'Thử lại').click()
  await page.waitForFunction(() => 'grant' in window)
  await page.evaluate(() => (window as unknown as { grant(): void }).grant())
  await expect(page.getByText('Đang bật hình từ camera…')).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-video', 'live')
  await page.clock.fastForward(30_000)
  await expect(alert).toContainText('Camera chưa gửi hình')
  await expect(page.locator('html')).toHaveAttribute('data-video', 'ended')
  expect(requested.some(url => url.includes('/vision/detector'))).toBe(false)
})

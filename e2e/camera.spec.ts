import { expect, test, type Page } from '@playwright/test'
import { button, choose, consent, enable, enableHere, point, prepare, type Pose } from './hand-fixture'

// Hold each hand shape over a board point long enough to count as stable.
function board(page: Page) {
  return async (x: number, y: number, pose: Pose = 'open', hands = 1) => {
    await point(page, 'canvas', x / 1200, y / 720, hands, pose)
    if (hands === 1) await page.waitForTimeout(250)
  }
}

/** A fist after an open hand picks up. An open hand after a fist drops. */
async function grab(page: Page, x: number, y: number) {
  await board(page)(x, y, 'open')
  await board(page)(x, y, 'closed')
}

async function drop(page: Page, x: number, y: number) {
  await board(page)(x, y, 'closed')
  await board(page)(x, y, 'open')
}

test('resume with touch without scoring interruption', async ({ page, hasTouch }) => {
  test.setTimeout(45000)
  await prepare(page)
  if (hasTouch) {
    await button(page, 'Phụ huynh').click()
    await page.getByRole('checkbox', { name: 'Chế độ gia đình' }).check()
    await button(page, 'Quay lại').click()
  }
  const center = () => point(page, 'html')
  const hand = board(page)
  const status = page.getByRole('status')
  const guide = page.getByText(/một tay vào giữa/i)
  await choose(page, 'Bữa tiệc thỏ con')
  await expect(status).toContainText('Giỏ còn 1 củ', { timeout: 12000 })
  await enableHere(page)
  await expect(guide).toBeVisible()
  await center()
  await expect(guide).toBeHidden()
  await grab(page, 132, 565)
  await expect(status).toContainText('Đang cầm')
  await drop(page, 600, 533)
  await expect(status).toContainText('Đĩa 1 có 1 củ')
  // The free-play bell never starts a challenge. Move away to rearm the dwell.
  await hand(1068, 610)
  await page.waitForTimeout(750)
  await expect(button(page, 'Thử thách')).toBeVisible()
  await hand(600, 260)
  await point(page, '[data-hand=next]')
  await expect(status).toContainText('Giỏ còn 2 củ')
  await grab(page, 96, 565)
  await expect(status).toContainText('Đang cầm')
  await drop(page, 360, 533)
  await expect(status).toContainText('Đĩa 1 có 1 củ')
  await grab(page, 132, 565)
  await expect(status).toContainText('Đang cầm')
  await hand(840, 533, 'closed')
  // A lost hand pauses after the short grace. A second hand pauses at once. Both return the carrot.
  await hand(840, 533, 'closed', hasTouch ? 0 : 2)
  await expect(guide).toBeVisible()
  await expect(status).not.toContainText('Đang cầm')
  await hand(840, 533)
  await page.waitForTimeout(1000)
  await expect(guide).toBeVisible()
  await button(page, 'Tắt camera').click()
  await expect(page.locator('html')).toHaveAttribute('data-video', 'ended')
  await expect(status).toContainText('Đĩa 1 có 1 củ')
  await expect(status).toContainText('Giỏ còn 1 củ')
  const canvas = page.locator('canvas')
  const rect = (await canvas.boundingBox())!
  for (const [x, y] of [[132, 565], [840, 533], [1068, 610]] as const) {
    const position = { x: x * rect.width / 1200, y: y * rect.height / 720 }
    if (hasTouch) await canvas.tap({ position })
    else await canvas.click({ position })
  }
  await expect(button(page, 'Chơi lại')).toBeVisible()
  await expect(page.locator('h1')).toContainText('Màn 1/6')
  await button(page, 'Thoát').click()
  await button(page, 'Quay lại').click()
  await button(page, 'Phụ huynh').click()
  await expect(page.getByText('Chưa chơi')).toHaveCount(7)
})

test('turn-taking needs reacquisition and a hidden page stays off', async ({ page, hasTouch }) => {
  await prepare(page)
  await enable(page)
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
  await expect(button(page, 'Bật camera')).toBeVisible()
})

test('denied or busy camera explains the cause and returns to ordinary play', async ({ page, hasTouch }) => {
  const name = hasTouch ? 'NotReadableError' : 'NotAllowedError'
  await page.addInitScript(name => {
    navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('Camera', name) }
  }, name)
  await page.goto('./')
  // The camera starts only inside a game or on the map, after the consent dialog.
  await choose(page, 'Bữa tiệc thỏ con')
  const status = page.getByRole('status')
  await expect(status).toContainText('Giỏ còn 1 củ', { timeout: 12000 })
  await (await consent(page)).click()
  await expect(page.getByRole('alert')).toContainText(hasTouch ? 'Camera đang bận' : 'chưa cho dùng camera')
  const canvas = page.locator('canvas')
  const box = (await canvas.boundingBox())!
  for (const [x, y] of [[132, 565], [600, 533], [1068, 610]] as const) {
    const position = { x: x * box.width / 1200, y: y * box.height / 720 }
    if (hasTouch) await canvas.tap({ position })
    else await canvas.click({ position })
  }
  await expect(status).toContainText('Đĩa 1 có 1 củ')
  await button(page, 'Thử thách').click()
  await expect(page.locator('h1')).toContainText('Màn 1/6')
})

async function startGuidedRound(page: Page) {
  await prepare(page)
  await choose(page, 'Bữa tiệc thỏ con')
  const status = page.getByRole('status')
  await expect(status).toContainText('Giỏ còn 1 củ', { timeout: 12000 })
  await expect(page.locator('html')).not.toHaveAttribute('data-video', 'live')
  await button(page, 'Thử thách').click()
  await expect(status).toContainText('Giỏ còn 2 củ')
  await enableHere(page)
  await point(page, 'html')
  await expect(button(page, 'Tạm dừng')).toBeEnabled()
  return status
}

test('leaving after a lost hand or during a paused hint skips assessment', async ({ page, hasTouch }) => {
  const status = await startGuidedRound(page)
  if (hasTouch) {
    await grab(page, 96, 565)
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
  // Thoát comes back to the map with the camera off; the parent corner is one step further.
  await expect(page.getByRole('heading', { level: 1, name: 'Hộp đồ chơi' })).toBeVisible()
  await expect(button(page, 'Bật camera')).toBeVisible()
  await button(page, 'Quay lại').click()
  await button(page, 'Phụ huynh').click()
  await expect(page.getByText('Chưa chơi')).toHaveCount(7)
})

test('stopping camera tracking with empty hands skips assessment', async ({ page, hasTouch }) => {
  const status = await startGuidedRound(page)
  if (hasTouch) {
    await grab(page, 96, 565)
    await expect(status).toContainText('Đang cầm')
    await drop(page, 360, 533)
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
  await button(page, 'Quay lại').click()
  await button(page, 'Phụ huynh').click()
  await expect(page.getByText('Chưa chơi')).toHaveCount(7)
})

test('losing a tracked hand before the first grab skips assessment', async ({ page }) => {
  await startGuidedRound(page)
  await point(page, 'html', 0.5, 0.5, 0)
  await expect(page.getByText(/một tay vào giữa/i)).toBeVisible()
  await button(page, 'Thoát').click()
  await button(page, 'Quay lại').click()
  await button(page, 'Phụ huynh').click()
  await expect(page.getByText('Chưa chơi')).toHaveCount(7)
})

test('leaving a level while holding a carrot stops tracking without recording a result', async ({ page }) => {
  const status = await startGuidedRound(page)
  await grab(page, 96, 565)
  await expect(status).toContainText('Đang cầm')
  await button(page, 'Thoát').click()
  await expect(page.locator('html')).toHaveAttribute('data-video', 'ended')
  await button(page, 'Quay lại').click()
  await button(page, 'Phụ huynh').click()
  await expect(page.getByText('Chưa hoàn thành')).toHaveCount(0)
  await expect(page.getByText('Chưa chơi')).toHaveCount(7)
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('edunova.v1') ?? '{}').results ?? [])).toEqual([])
})

test('a stalled or failed detector releases the camera', async ({ page, hasTouch }) => {
  await prepare(page)
  await page.route('**/vision/detector.ts*', route => route.fulfill({
    contentType: 'application/javascript',
    body: hasTouch
      ? 'export const createDetector = async () => ({ detect: () => new Promise(() => {}), close() {} })'
      : 'export const createDetector = async () => { throw new Error("Model missing") }',
  }))
  await button(page, 'Chơi ngay').click()
  await (await consent(page)).click()
  await expect(page.getByRole('alert')).toContainText(hasTouch ? 'Chưa nhận được hình' : 'Không dùng được camera')
  await expect(page.locator('html')).toHaveAttribute('data-video', 'ended')
})

test('frame timing readout appears only when an adult opens the probe', async ({ page }) => {
  const requested: string[] = []
  page.on('request', request => requested.push(request.url()))
  await prepare(page)
  await enable(page)
  await point(page, 'html')
  await expect(page.getByText(/một tay vào giữa/i)).toBeHidden()
  await page.waitForTimeout(1200)
  await expect(page.getByRole('complementary', { name: 'Đo kỹ thuật camera' })).toHaveCount(0)
  expect(requested.some(url => url.includes('/vision/probe'))).toBe(false)

  await prepare(page, './?kiem-tra-camera')
  await enable(page)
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
    // The map lets a family turn the camera on before choosing a game.
    await button(page, 'Chơi ngay').click()
    await page.clock.install()
    const html = page.locator('html')
    const preparing = page.getByText(/chuẩn bị nhận diện tay… Có thể mất đến 2 phút/i)
    const start = async () => {
      await (await consent(page)).click()
      await expect(preparing).toBeInViewport({ ratio: 0.95 })
      await expect(html).toHaveAttribute('data-video', 'live')
      await expectClickable(page, 'Hủy bật camera', 'Quay lại', 'Bong bóng sắc màu')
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
    await expectClickable(page, 'Bật camera', 'Quay lại', 'Ngôi nhà hình khối', 'Thử lại', 'Đóng thông báo')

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
  await button(page, 'Chơi ngay').click()
  await page.clock.install()
  const alert = page.getByRole('alert')
  await (await consent(page)).click()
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

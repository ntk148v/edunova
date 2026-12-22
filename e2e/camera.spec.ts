import { expect, test, type Page } from '@playwright/test'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

// Keep video decoding, stream cleanup, hand input and the game real. Supply a
// controllable palm at the detector boundary in the Vite development server.
async function prepare(page: Page, path = './') {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const canvas = document.createElement('canvas')
      const stream = canvas.captureStream(30)
      const track = stream.getVideoTracks()[0]!
      const tick = () => {
        document.documentElement.dataset.video = track.readyState
        if (track.readyState === 'ended') return
        canvas.getContext('2d')!.fillRect(0, 0, 100, 100)
        setTimeout(tick, 32)
      }
      tick()
      return stream
    }
  })
  await page.route('**/vision/detector.ts*', route => route.fulfill({
    contentType: 'application/javascript',
    body: 'export const createDetector = async () => ({ detect: () => window.palms ?? [], close() {} })',
  }))
  await page.goto(path)
}

async function enable(page: Page) {
  await button(page, 'Chơi bằng camera').click()
  await expect(page.getByRole('dialog')).toContainText('micro')
  await expect(page.locator('html')).not.toHaveAttribute('data-video', 'live')
  await button(page, 'Bật camera').click()
  await expect(button(page, 'Tắt camera')).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-video', 'live')
}

async function point(page: Page, selector: string, x = 0.5, y = 0.5, hands = 1) {
  const box = (await page.locator(selector).boundingBox())!
  await page.evaluate(({ box, x, y, hands }) => {
    Object.assign(window, {
      palms: Array(hands).fill({
        x: 1 - (box.x + box.width * x) / innerWidth,
        y: (box.y + box.height * y) / innerHeight,
      }),
    })
  }, { box, x, y, hands })
}

test('resume with touch without scoring interruption', async ({ page, hasTouch }) => {
  test.setTimeout(45000)
  await prepare(page)
  if (hasTouch) {
    await button(page, 'Phụ huynh').click()
    await page.getByRole('checkbox', { name: 'Chế độ gia đình' }).check()
    await button(page, 'Quay lại').click()
  }
  await enable(page)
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
  await expect(button(page, 'Chơi bằng camera')).toBeVisible()
})

test('denied permission returns to ordinary play', async ({ page }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => { throw new DOMException('Denied', 'NotAllowedError') }
  })
  await page.goto('./')
  await button(page, 'Chơi bằng camera').click()
  await button(page, 'Bật camera').click()
  await expect(page.getByRole('alert')).toContainText('camera')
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
  await expect(page.getByRole('alert')).toContainText('camera')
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

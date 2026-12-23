import { expect, test, type Page } from '@playwright/test'
import { button, choose, enable, point, prepare } from './hand-fixture'

type Pose = 'open' | 'closed'

test.beforeEach(({ hasTouch }) => {
  test.skip(hasTouch || !!process.env.PREVIEW_BASE, 'Synthetic detector uses the dev server on laptop')
})

// A real hand holds each shape for a few frames. Wait long enough for the shape to count as stable.
function board(page: Page) {
  return async (x: number, y: number, pose: Pose, hands = 1) => {
    await point(page, 'canvas', x / 1200, y / 720, hands, pose)
    if (hands === 1) await page.waitForTimeout(250)
  }
}

async function gone(page: Page, ms: number) {
  await page.evaluate(() => Object.assign(window, { palms: [] }))
  await page.waitForTimeout(ms)
}

test('a fist picks up a carrot, an open hand drops it, and brief losses do not need a new start', async ({ page }) => {
  test.setTimeout(60000)
  await prepare(page)
  await enable(page, 'grip')
  const hand = board(page)
  const status = page.getByRole('status')
  const guide = page.getByText(/một tay vào giữa/i)
  const cursor = page.locator('.hand-cursor')
  await expect(guide).toContainText('nắm tay để cầm')
  await point(page, 'html', 0.5, 0.5, 1, 'open')
  await expect(guide).toBeHidden()
  await point(page, '[data-hand=bong]', 0.5, 0.5, 1, 'open')
  await expect(status).toContainText('Giỏ còn 1 củ', { timeout: 12000 })

  // An open hand only aims. It never picks up by waiting.
  await hand(132, 565, 'open')
  await expect(cursor).toHaveAttribute('data-look', 'open')
  await page.waitForTimeout(1000)
  await expect(status).not.toContainText('Đang cầm')
  await hand(132, 565, 'closed')
  await expect(status).toContainText('Đang cầm')
  await expect(cursor).toHaveAttribute('data-look', 'closed')
  await hand(600, 533, 'closed')
  await page.waitForTimeout(1000)
  await expect(status).toContainText('Đang cầm')
  await hand(600, 533, 'open')
  await expect(status).toContainText('Đĩa 1 có 1 củ')
  await expect(status).not.toContainText('Đang cầm')
  // Buttons and the bell keep the dwell.
  await hand(1068, 610, 'open')
  await expect(button(page, 'Chơi tiếp')).toBeVisible()
  await point(page, '[data-hand=next]', 0.5, 0.5, 1, 'open')
  await expect(status).toContainText('Giỏ còn 2 củ')

  // A one-frame loss on the way to a carrot keeps the turn.
  await hand(320, 460, 'open')
  await gone(page, 150)
  await hand(160, 530, 'open')
  await page.waitForTimeout(600)
  await expect(guide).toBeHidden()
  await hand(96, 565, 'open')
  await hand(96, 565, 'closed')
  await expect(status).toContainText('Đang cầm')

  // Lost while carrying, back with an open hand over a plate: the carrot goes home, nothing drops.
  await hand(360, 533, 'closed')
  await gone(page, 150)
  await hand(360, 533, 'open')
  await expect(status).not.toContainText('Đang cầm')
  await expect(status).toContainText('Giỏ còn 2 củ')
  await expect(guide).toBeHidden()

  // Lost while carrying, back with a fist: carrying continues and opening drops.
  await hand(96, 565, 'open')
  await hand(96, 565, 'closed')
  await expect(status).toContainText('Đang cầm')
  await hand(360, 533, 'closed')
  await gone(page, 150)
  await hand(360, 533, 'closed')
  await page.waitForTimeout(300)
  await expect(status).toContainText('Đang cầm')
  await hand(360, 533, 'open')
  await expect(status).toContainText('Đĩa 1 có 1 củ')
  await expect(guide).toBeHidden()

  // A short loss that comes back far away may be another child: start again from the center.
  await hand(160, 530, 'open')
  await gone(page, 150)
  await hand(1000, 200, 'open')
  await expect(guide).toBeVisible()
  await point(page, 'html', 0.5, 0.5, 1, 'open')
  await expect(guide).toBeHidden()

  // A long loss pauses and needs the center again. A fist that was never open does not grab.
  await gone(page, 1000)
  await expect(guide).toBeVisible()
  await point(page, 'html', 0.5, 0.5, 1, 'closed')
  await expect(guide).toBeHidden()
  await hand(132, 565, 'closed')
  await page.waitForTimeout(800)
  await expect(status).not.toContainText('Đang cầm')

  // A second hand pauses at once, even while carrying.
  await hand(132, 565, 'open')
  await hand(132, 565, 'closed')
  await expect(status).toContainText('Đang cầm')
  await hand(840, 533, 'closed', 2)
  await expect(guide).toBeVisible({ timeout: 300 })
  await expect(status).not.toContainText('Đang cầm')
  await button(page, 'Thoát').click()
  await button(page, 'Phụ huynh').click()
  // The interrupted round is not scored.
  await expect(page.getByText('Chưa chơi')).toHaveCount(3)
})

test('a fist fits the circle into the house', async ({ page }) => {
  await prepare(page, './?toybox')
  await button(page, 'Hộp đồ chơi').click()
  await button(page, 'Ngôi nhà hình khối').click()
  await button(page, 'Thử thách').click()
  await button(page, 'Bật camera').click()
  await choose(page, 'grip')
  await page.getByRole('dialog').getByRole('button', { name: 'Bật camera' }).click()
  await expect(button(page, 'Tắt camera')).toBeVisible()
  const hand = board(page)
  const status = page.getByRole('status')
  await point(page, 'html', 0.5, 0.5, 1, 'open')
  await expect(button(page, 'Tạm dừng')).toBeEnabled()
  await hand(150, 540, 'open')
  await hand(150, 540, 'closed')
  await expect(status).toContainText('Đang cầm khối tròn')
  await hand(840, 460, 'closed')
  await hand(840, 460, 'open')
  await expect(button(page, 'Chơi lại')).toBeVisible()
})

test('the hold-still choice still picks up by waiting', async ({ page }) => {
  await prepare(page)
  await enable(page, 'dwell')
  const status = page.getByRole('status')
  await point(page, 'html')
  await expect(page.getByText(/một tay vào giữa/i)).toBeHidden()
  await point(page, '[data-hand=bong]')
  await expect(status).toContainText('Giỏ còn 1 củ', { timeout: 12000 })
  await expect(page.locator('.hand-cursor')).not.toHaveAttribute('data-look', /./)
  await point(page, 'canvas', 132 / 1200, 565 / 720)
  await expect(status).toContainText('Đang cầm')
  // A brief loss while carrying keeps the carrot and the turn in this mode too.
  await gone(page, 150)
  await point(page, 'canvas', 140 / 1200, 560 / 720)
  await page.waitForTimeout(300)
  await expect(status).toContainText('Đang cầm')
  await expect(page.getByText(/một tay vào giữa/i)).toBeHidden()
})

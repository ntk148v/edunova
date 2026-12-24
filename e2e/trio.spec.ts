import { test, expect, type Page } from '@playwright/test'
import { button, enableHere, point, prepare } from './hand-fixture'

const targets = {
  a: [850, 365], b: [665, 302], c: [390, 270],
  k1: [835, 115], k2: [1080, 200], k3: [120, 240],
} as const
type Target = keyof typeof targets
const storage = (page: Page) => page.evaluate(() => localStorage.getItem('edunova.v1'))
const bonus = (page: Page) => button(page, 'Cứu ba bạn')

async function pick(page: Page) {
  await button(page, 'Chọn màn').click()
  await expect(bonus(page)).toBeVisible()
  await bonus(page).click()
  await expect(page.locator('h1')).toHaveText('Cứu ba bạn bằng sáu sợi tơ nhé!')
}

function controller(page: Page, touch: boolean) {
  return async (...route: Target[]) => {
    for (const key of route) {
      const [x, y] = targets[key]
      const box = (await page.locator('canvas').boundingBox())!
      const px = box.x + box.width * x / 1200
      const py = box.y + box.height * y / 720
      if (touch) await page.touchscreen.tap(px, py)
      else await page.mouse.click(px, py)
    }
  }
}

test('unlock, undo, escape a dead end and rescue three without a star', async ({ page, hasTouch }) => {
  await page.emulateMedia({ reducedMotion: hasTouch ? 'reduce' : 'no-preference' })
  if (hasTouch) await page.setViewportSize({ width: 480, height: 320 })
  await page.goto('./?ban-to')
  await pick(page)
  const click = (name: string) => button(page, name).click()
  const tools = page.locator('.route-tools')
  const fire = controller(page, hasTouch)
  const locked = page.getByText('Cần chìa khóa để mở cổng!', { exact: true })
  await fire('k3')
  await expect(page.getByRole('status')).toContainText('Tơ chưa tới. Hãy chọn đích có vòng sáng')
  await expect(tools).toContainText('Còn 6 sợi tơ')
  await fire('a', 'c')
  await expect(locked).toBeVisible()
  await expect(tools).toContainText('Còn 5 sợi tơ')
  await click('Nghe lại')
  await fire('k1')
  await expect(tools).toContainText('1/3')
  await click('Hoàn tác')
  await fire('c')
  await expect(locked).toBeVisible()
  await expect(tools).toContainText('0/3')
  await fire('b')
  await expect(tools).toContainText('Lùi một bước nhé!')
  await fire('k2')
  await expect(tools).toContainText('1/3')
  await click('Hoàn tác')
  await expect(tools).toContainText('Lùi một bước nhé!')
  await click('Hoàn tác')
  await expect(tools).not.toContainText('Lùi một bước nhé!')
  await fire('k1')
  await click('Làm lại từ đầu')
  await expect(tools).toContainText('Còn 6 sợi tơ')
  await fire('a', 'k1', 'c', 'k3', 'b', 'k2')
  await click('Chơi lại')
  await expect(tools).toContainText('0/3')
  await fire('a', 'c')
  await expect(locked).toBeVisible()
  await click('Thoát')
  await expect(page.locator('.toy-chest button')).toHaveCount(4)
  await expect(page.locator('[data-star]')).toHaveCount(0)
  expect(await storage(page)).toBeNull()
})

test('the other route preserves a previous result and the six standard levels', async ({ page, hasTouch }) => {
  const saved = JSON.stringify({ version: 1, results: [
    { game: 'silk', task: 'rescue', skill: 'planning', outcome: 'helped' },
  ], settings: { volume: 0, family: true } })
  await page.goto('./?ban-to')
  await page.evaluate(data => localStorage.setItem('edunova.v1', data), saved)
  await page.reload()
  await pick(page)
  await controller(page, hasTouch)('b', 'k2', 'a', 'k1', 'c', 'k3')
  await expect(button(page, 'Chơi lại')).toBeVisible()
  expect(await storage(page)).toBe(saved)
  await button(page, 'Chọn màn').click()
  await button(page, 'Màn 1').click()
  await expect(page.locator('h1')).toContainText('Màn 1/6')
  const canvas = page.locator('canvas')
  const box = (await canvas.boundingBox())!
  const x = box.x + box.width * 420 / 1200
  const y = box.y + box.height * 250 / 720
  if (hasTouch) await page.touchscreen.tap(x, y)
  else await page.mouse.click(x, y)
  await expect(button(page, 'Màn tiếp')).toBeVisible()
  await pick(page)
  await expect(page.locator('.route-tools')).toContainText('Còn 6 sợi tơ')
})

test('the mission fits the picker, leaving the camera centre empty', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'Same CSS layout')
  await page.goto('./?ban-to')
  await button(page, 'Chọn màn').click()
  await expect(bonus(page)).toBeVisible()
  await page.evaluate(() => document.fonts.ready)
  for (const [width, height] of [[320, 568], [568, 320], [390, 844], [820, 1180], [1200, 900]] as const) {
    await page.setViewportSize({ width, height })
    await expect(page.getByRole('dialog').getByRole('button')).toHaveCount(8)
    const issues = await page.getByRole('dialog').evaluate(dialog => {
      const problems = [...dialog.querySelectorAll('button')].filter(button => {
        const r = button.getBoundingClientRect()
        return r.width < 44 || r.height < 44 || r.left < 0 || r.top < 0 ||
          r.bottom > innerHeight || r.right > innerWidth ||
          !button.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
      }).map(b => b.textContent)
      if (document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest('button')) problems.push('centre')
      return problems
    })
    expect(issues, String(width)).toEqual([])
  }
  await page.keyboard.press('Escape')
  await expect(button(page, 'Chọn màn')).toBeFocused()
})

test('camera selects the mission, loses a lock, then completes it without saving', async ({ page, hasTouch }) => {
  test.skip(hasTouch || !!process.env.PREVIEW_BASE, 'Synthetic hand needs the dev server')
  test.setTimeout(50000)
  await prepare(page, './?ban-to')
  await enableHere(page)
  await point(page, 'html')
  await expect(page.locator('.camera-guide')).toBeHidden()
  await point(page, '[data-hand=levels]')
  await expect(bonus(page)).toBeVisible()
  await point(page, 'html')
  await page.waitForTimeout(850)
  await expect(bonus(page)).toBeVisible()
  await point(page, '[data-hand=bonus]')
  const status = page.getByRole('status')
  await expect(status).toContainText('Còn 6 sợi')
  const aim = (key: Target, pose: 'open' | 'silk', hands = 1) =>
    point(page, 'canvas', targets[key][0] / 1200, targets[key][1] / 720, hands, pose)
  await aim('b', 'open')
  await expect(status).toContainText('Đã ngắm')
  await aim('b', 'open', 0)
  await expect(page.locator('.hand-cursor')).toHaveAttribute('data-look', 'lost')
  await aim('b', 'silk')
  await page.waitForTimeout(500)
  await expect(status).toContainText('Đã bắn 0 lần')
  let shots = 0
  for (const key of ['b', 'k2', 'a', 'k1', 'c', 'k3'] as const) {
    await aim(key, 'open')
    await expect(status).toContainText('Đã ngắm')
    await aim(key, 'silk')
    await expect(status).toContainText(`Đã bắn ${++shots} lần`)
    if (shots === 1) {
      await page.waitForTimeout(800)
      await expect(status).toContainText('Đã bắn 1 lần')
    }
  }
  await expect(button(page, 'Chơi lại')).toBeVisible()
  await button(page, 'Thoát').click()
  await expect(page.locator('html')).toHaveAttribute('data-video', 'ended')
  expect(await storage(page)).toBeNull()
})

test('the toolbar stays clear of the full aim circles in short landscape', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'Sizes also tested with taps on a 480px screen')
  await page.goto('./?ban-to')
  await pick(page)
  const shoot = controller(page, false)
  for (const key of ['a', 'b'] as const) {
    await shoot(key)
    await expect(page.locator('.route-tools button')).toHaveCount(2)
    for (const width of [480, 568, 896]) {
      await page.setViewportSize({ width, height: 320 })
      const overlap = await page.locator('canvas').evaluate((canvas, centres) => {
        const frame = canvas.getBoundingClientRect()
        const unit = frame.width / 1200
        return [...document.querySelectorAll('.route-tools button, .route-tools strong')].some(el => {
          const r = el.getBoundingClientRect()
          if (r.top < 0 || r.left < 0 || r.right > innerWidth || r.bottom > innerHeight) return true
          return centres.some(([x, y]) => {
            const px = frame.left + x * unit
            const py = frame.top + y * unit
            return Math.hypot(px - Math.max(r.left, Math.min(px, r.right)),
              py - Math.max(r.top, Math.min(py, r.bottom))) < 110 * unit
          })
        })
      }, Object.values(targets))
      expect(overlap, String(width)).toBe(false)
    }
  }
})

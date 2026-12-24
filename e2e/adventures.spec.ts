import { expect, test, type Page } from '@playwright/test'
import { button, enableHere, point, prepare } from './hand-fixture'

async function open(page: Page, title: string) {
  await page.goto('./')
  await button(page, '6–8 tuổi').click()
  await button(page, 'Chơi ngay').click()
  await button(page, title).click()
  await expect(button(page, 'Thử thách')).toBeVisible({ timeout: 15000 })
}

function controller(page: Page, touch: boolean) {
  return async (x: number, y: number) => {
    const box = (await page.locator('canvas').boundingBox())!
    const px = box.x + box.width * x / 1200
    const py = box.y + box.height * y / 720
    if (touch) await page.touchscreen.tap(px, py)
    else await page.mouse.click(px, py)
  }
}

test('balance both pans, reject a duplicate pair and earn one star', async ({ page, hasTouch }) => {
  await open(page, 'Cân bằng cà rốt')
  const tap = controller(page, hasTouch)
  const status = page.getByRole('status')
  await tap(150, 625)
  await expect(status).toContainText('Đĩa trái: 1')
  await tap(150, 625)
  await expect(status).toContainText('Đĩa trái: trống')
  await button(page, 'Thử thách').click()
  const bell = () => tap(105, 95)
  // Alternating puzzle sets. A fresh scene always starts with the first set.
  const rows = [[420], [240, 600], [240, 780], [600], [150, 870], [150, 510]]
  for (const [index, choices] of rows.entries()) {
    await expect(page.locator('h1')).toContainText(`Màn ${index + 1}/6`)
    for (const x of choices) await tap(x, 625)
    await bell()
    if (index === 5) {
      await expect(status).toContainText('Đã có 6+9 = 15')
      for (const x of [510, 150]) await tap(x, 625)
      await bell()
      await expect(status).toContainText('Cặp này có rồi. 6+9 = 15')
      for (const x of [330, 690]) await tap(x, 625)
      await bell()
      await button(page, 'Chơi lại').click()
    } else await button(page, 'Màn tiếp').click()
  }
  await button(page, 'Thoát').click()
  await expect(page.locator('[data-toy=scale]')).toHaveAttribute('data-star', 'fresh')
  await expect(page.locator('[data-star]')).toHaveCount(1)
  await button(page, 'Quay lại').click()
  await button(page, 'Phụ huynh').click()
  await expect(page.locator('dl > div').filter({ hasText: 'Cân bằng cà rốt' })).toContainText('Làm sau gợi ý')
})

test('program six crossings, inspect and repair the broken route unaided', async ({ page, hasTouch }) => {
  test.setTimeout(75000)
  await page.emulateMedia({ reducedMotion: hasTouch ? 'reduce' : 'no-preference' })
  await open(page, 'Ếch con tìm đường')
  const tap = controller(page, hasTouch)
  const keys = { R: [1115, 420], U: [960, 260], D: [960, 420] } as const
  const run = () => tap(805, 625)
  await tap(...keys.R)
  await button(page, 'Thử thách').click()
  for (const [i, program] of ['RR', 'RRUU', 'URRDR', 'RURDR', 'RUDRDUR', 'UR'].entries()) {
    await expect(page.locator('h1')).toContainText(`Màn ${i + 1}/6`)
    if (i === 5) {
      await run()
      await expect(page.getByRole('status')).toContainText('Sửa bước 6', { timeout: 12000 })
      await tap(960, 625)
    }
    for (const key of program) {
      const [x, y] = keys[key as keyof typeof keys]
      await tap(x, y)
    }
    await run()
    await button(page, i === 5 ? 'Chơi lại' : 'Màn tiếp').click({ timeout: 12000 })
  }
  await button(page, 'Thoát').click()
  await expect(page.locator('[data-toy=frog]')).toHaveAttribute('data-star', 'fresh')
  await button(page, 'Quay lại').click()
  await button(page, 'Phụ huynh').click()
  await expect(page.locator('dl > div').filter({ hasText: 'Ếch con tìm đường' })).toContainText('Tự làm')
})

test('holding Đi through a splash never starts a second run', async ({ page, hasTouch }) => {
  test.skip(hasTouch || !!process.env.PREVIEW_BASE, 'Synthetic hand needs the dev server')
  await prepare(page)
  await button(page, '6–8 tuổi').click()
  await button(page, 'Chơi ngay').click()
  await button(page, 'Ếch con tìm đường').click()
  await button(page, 'Thử thách').click()
  await enableHere(page)
  await point(page, 'html')
  await expect(page.locator('.camera-guide')).toBeHidden()
  await point(page, 'canvas', 805 / 1200, 420 / 720)
  const status = page.getByRole('status')
  await expect(status).toContainText('Đã xếp 1')
  await point(page, 'canvas', 805 / 1200, 625 / 720)
  await expect(status).toContainText('Sửa bước 1')
  await page.waitForTimeout(1300)
  await expect(status).toContainText('Sửa bước 1')
  await button(page, 'Thoát').click()
  await expect(page.locator('html')).toHaveAttribute('data-video', 'ended')
  expect(await page.evaluate(() => localStorage.getItem('edunova.v1'))).toBeNull()
})

test('a palm selects a basket once and rings the bell to balance the scale', async ({ page, hasTouch }) => {
  test.skip(hasTouch || !!process.env.PREVIEW_BASE, 'Synthetic hand needs the dev server')
  await prepare(page)
  await button(page, '6–8 tuổi').click()
  await button(page, 'Chơi ngay').click()
  await enableHere(page)
  await point(page, 'html')
  await expect(page.locator('.camera-guide')).toBeHidden()
  await point(page, '[data-hand=scale]')
  await expect(button(page, 'Thử thách')).toBeVisible({ timeout: 15000 })
  await point(page, '[data-hand=next]')
  await expect(page.locator('h1')).toContainText('Màn 1/6')
  await point(page, 'canvas', 420 / 1200, 625 / 720)
  const status = page.getByRole('status')
  await expect(status).toContainText('Đĩa trái: 5')
  await page.waitForTimeout(900)
  await expect(status).toContainText('Đĩa trái: 5')
  await point(page, 'canvas', 105 / 1200, 95 / 720)
  await expect(button(page, 'Màn tiếp')).toBeVisible()
  await button(page, 'Thoát').click()
  await expect(page.locator('html')).toHaveAttribute('data-video', 'ended')
  await expect(page.locator('[data-toy=scale]')).toHaveAttribute('data-star', 'fresh')
})

async function bonus(page: Page, game: string, name: string) {
  await open(page, game)
  await button(page, 'Chọn màn').click()
  await expect(page.getByRole('dialog').getByRole('button', { name: /^Màn / })).toHaveCount(6)
  await button(page, name).click()
  await expect(page.locator('.level-badge')).toHaveCount(0)
}

test('three balances keep earlier equalities and alternate on replay without saving', async ({ page, hasTouch }) => {
  await bonus(page, 'Cân bằng cà rốt', 'Ghép ba cặp')
  const tap = controller(page, hasTouch)
  const status = page.getByRole('status')
  const ring = async (...slots: number[]) => {
    for (const slot of slots) await tap(150 + slot * 180, 625)
    await tap(105, 95)
  }
  await ring(0)
  await expect(status).toContainText('Chọn 1 giỏ')
  await ring(5)
  await expect(status).toContainText('trái đang nặng')
  await ring(1)
  await expect(status).toContainText('1/3: 8+1 = 5+4')
  await ring(2, 3)
  await ring(5, 1)
  await expect(status).toContainText('2/3: 8+1 = 5+4, 8+4 = 5+7')
  await expect(status).toContainText('Cặp này có rồi')
  await ring(0, 4)
  await expect(status).toContainText('3/3')
  const original = page.viewportSize()!
  for (const [width, height] of [[568, 320], [320, 568], [1024, 768]] as const) {
    await page.setViewportSize({ width, height })
    const board = (await page.locator('canvas').boundingBox())!
    const replay = (await button(page, 'Chơi lại').boundingBox())!
    expect(replay.y).toBeGreaterThan(board.y + board.height * 0.65)
    expect(replay.y + replay.height).toBeLessThan(height)
  }
  await page.setViewportSize(original)
  await button(page, 'Chơi lại').click()
  await expect(status).toContainText('Đĩa trái: 6. Đĩa phải: 10. Đã tìm 0/3')
  await ring(5, 0)
  await ring(1, 3)
  await ring(2, 4)
  await expect(status).toContainText('3/3')
  await button(page, 'Chọn màn').click()
  await button(page, 'Màn 1').click()
  await expect(page.locator('h1')).toContainText('Màn 1/6')
  await button(page, 'Thoát').click()
  await expect(page.locator('[data-star]')).toHaveCount(0)
  expect(await page.evaluate(() => localStorage.getItem('edunova.v1'))).toBeNull()
})

test('a sunk leaf stops the program, editing restores the pond and preserves a prior star', async ({ page, hasTouch }) => {
  test.setTimeout(45000)
  await page.emulateMedia({ reducedMotion: hasTouch ? 'reduce' : 'no-preference' })
  await open(page, 'Ếch con tìm đường')
  const tap = controller(page, hasTouch)
  const status = page.getByRole('status')
  const keys: Record<string, [number, number]> = {
    R: [1115, 420], L: [805, 420], U: [960, 260], D: [960, 420], B: [960, 625], G: [805, 625],
  }
  const enter = async (program: string) => {
    for (const key of program) await tap(...keys[key]!)
  }
  const saved = () => page.evaluate(() => localStorage.getItem('edunova.v1'))
  await button(page, 'Thử thách').click()
  await enter('RRG')
  await expect(button(page, 'Màn tiếp')).toBeVisible()
  await expect.poll(saved).not.toBeNull()
  const before = await saved()
  await button(page, 'Chọn màn').click()
  await button(page, 'Lá chìm').click()
  await expect(page.locator('h1')).toContainText('Rời lá là lá chìm')
  await enter('RRUDG')
  await expect(status).toContainText('Lá chìm ở bước 4', { timeout: 12000 })
  await expect(status).toContainText('Đã xếp 4')
  await enter('BLURRG')
  await expect(button(page, 'Chơi lại')).toBeVisible({ timeout: 14000 })
  await button(page, 'Chơi lại').click()
  await expect(status).toContainText('Đã xếp 0')
  await enter('RLG')
  await expect(status).toContainText('Lá chìm ở bước 2', { timeout: 8000 })
  await button(page, 'Thoát').click()
  await expect(page.locator('[data-toy=frog]')).toHaveAttribute('data-star', 'fresh')
  expect(await saved()).toBe(before)
})

test('camera selection and pause keep a sinking program editable', async ({ page, hasTouch }) => {
  test.skip(hasTouch || !!process.env.PREVIEW_BASE, 'Synthetic hand needs the dev server')
  await prepare(page)
  await button(page, '6–8 tuổi').click()
  await button(page, 'Chơi ngay').click()
  await button(page, 'Ếch con tìm đường').click()
  await enableHere(page)
  await point(page, 'html')
  await expect(page.locator('.camera-guide')).toBeHidden()
  await point(page, '[data-hand=levels]')
  await expect(button(page, 'Lá chìm')).toBeVisible()
  await point(page, '[data-hand=bonus]')
  await expect(page.locator('h1')).toContainText('Rời lá là lá chìm')
  // A pointer on the canvas stops the camera. Queue and start by dwelling.
  await point(page, 'canvas', 1115 / 1200, 420 / 720)
  await expect(page.getByRole('status')).toContainText('Đã xếp 1')
  await point(page, 'canvas', 960 / 1200, 260 / 720)
  await expect(page.getByRole('status')).toContainText('Đã xếp 2')
  await point(page, 'canvas', 805 / 1200, 625 / 720)
  await expect(page.getByRole('status')).toContainText('Ếch đang đi')
  await button(page, 'Tắt camera').click()
  await expect(page.getByRole('status')).toContainText('Chọn Đi để thử lại. Đã xếp 2')
  await expect(page.locator('html')).toHaveAttribute('data-video', 'ended')
  await button(page, 'Thoát').click()
  expect(await page.evaluate(() => localStorage.getItem('edunova.v1'))).toBeNull()
})

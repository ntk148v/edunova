import { test, expect } from '@playwright/test'
import { button, enableHere, point, prepare } from './hand-fixture'

test('silk shortcut works without camera and respects pilot', async ({ page, hasTouch }) => {
  await page.goto('./?ban-to')
  const canvas = page.locator('canvas')
  await expect(button(page, 'Thử thách')).toBeVisible()
  const b = (await canvas.boundingBox())!
  const x = b.x + b.width / 2
  const y = b.y + b.height * 188 / 720
  if (hasTouch) await page.touchscreen.tap(x, y)
  else await page.mouse.click(x, y)
  await expect(page.getByRole('status')).toContainText('Đã bắn 1 lần')
  await button(page, 'Thoát').click()
  await expect(page.locator('.toy-chest button')).toHaveCount(4)
  expect(new URL(page.url()).searchParams.has('ban-to')).toBe(false)
  await page.goto('./?pilot&ban-to')
  await expect(page.locator('h1')).toHaveText('Bữa tiệc thỏ con')
})

test('a stable fold fires once, and a tracking loss cancels a locked shot', async ({ page, hasTouch }) => {
  test.skip(hasTouch || !!process.env.PREVIEW_BASE, 'Synthetic hand needs the dev server')
  await prepare(page, './?ban-to')
  const status = page.getByRole('status')
  await enableHere(page)
  await expect(page.locator('.camera-guide')).toBeVisible()
  await point(page, 'html')
  await expect(page.locator('.camera-guide')).toBeHidden()
  const pose = (shape: 'open' | 'silk', hands = 1) => point(page, 'canvas', 260 / 1200, 306 / 720, hands, shape)
  await pose('open')
  await expect(status).toContainText('Đã ngắm')
  await page.waitForTimeout(750)
  await expect(status).toContainText('Đã bắn 0 lần')
  await pose('silk')
  await expect(status).toContainText('Đã bắn 1 lần')
  await expect(page.locator('.hand-cursor')).toHaveAttribute('data-look', 'silk')
  await page.waitForTimeout(500)
  await expect(status).toContainText('Đã bắn 1 lần')
  await pose('open')
  await expect(status).toContainText('Đã ngắm')
  await pose('open', 0)
  await expect(page.locator('.hand-cursor')).toHaveAttribute('data-look', 'lost')
  await pose('silk')
  await page.waitForTimeout(350)
  await expect(status).toContainText('Xòe tay ngắm lại')
  await pose('open')
  await expect(status).toContainText('Đã ngắm')
  await pose('silk')
  await expect(status).toContainText('Đã bắn 2 lần')
  await button(page, 'Thoát').click()
  await expect(page.locator('html')).toHaveAttribute('data-video', 'ended')
  await expect(page.locator('.toy-chest button')).toHaveCount(4)
})

test('six river challenges, undo, star, replay and private age switch', async ({ page, hasTouch }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./')
  const click = (name: string) => button(page, name).click()
  await click('6–8 tuổi')
  await click('Chơi ngay')
  await click('Biệt đội Tơ')
  await click('Thử thách')
  const canvas = page.locator('canvas')
  const fire = async (x: number, y: number) => {
    const box = (await canvas.boundingBox())!
    const px = box.x + x * box.width / 1200
    const py = box.y + y * box.height / 720
    if (hasTouch) await page.touchscreen.tap(px, py)
    else await page.mouse.click(px, py)
  }
  const routes = [
    [[420,250]], [[485,245]], [[430,210],[1030,340]],
    [[300,250],[600,200],[920,270]], [[490,320],[120,275],[720,295],[1080,285]],
    [[715,340],[640,120],[490,290],[1070,350],[1050,115]],
  ] as const
  for (const [i, route] of routes.entries()) {
    await expect(page.locator('h1')).toContainText('Màn ' + (i + 1) + '/6')
    if (i === 5) {
      await fire(125,255)
      await expect(page.getByRole('status')).toContainText('Hết đường')
      await click('Hoàn tác')
      await expect(page.getByRole('status')).toContainText('Còn 5 sợi')
    }
    for (const [x,y] of route) await fire(x,y)
    await click(i < 5 ? 'Màn tiếp' : 'Chơi lại')
  }
  await expect(page.locator('h1')).toContainText('Màn 6/6')
  await click('Thoát')
  await expect(page.locator('[data-toy="silk"]')).toHaveAttribute('data-star', 'fresh')
  await click('Quay lại')
  await click('3–5 tuổi')
  await click('Chơi ngay')
  await expect(page.locator('.toy-chest button')).toHaveCount(5)
  await expect(page.locator('[data-star]')).toHaveCount(0)
  const saved = await page.evaluate(() => JSON.parse(JSON.stringify(localStorage)))
  expect(Object.keys(saved)).toEqual(['edunova.v1'])
  expect(JSON.parse(saved['edunova.v1']).results).toEqual([
    { game: 'silk', task: 'rescue', skill: 'planning', outcome: 'helped' },
  ])
  await page.reload()
  await expect(button(page, '3–5 tuổi')).toHaveAttribute('aria-pressed', 'true')
})

test('camera interruption keeps a completed silk round out of progress', async ({ page, hasTouch }) => {
  test.skip(hasTouch || !!process.env.PREVIEW_BASE, 'Synthetic hand needs the dev server')
  await prepare(page, './?ban-to')
  await button(page, 'Chọn màn').click()
  await button(page, 'Màn 2').click()
  await enableHere(page)
  await point(page, 'html')
  await expect(page.locator('.camera-guide')).toBeHidden()
  await button(page, 'Tạm dừng').click()
  await expect(page.locator('.camera-guide')).toBeVisible()
  // Changing players requires the first hand to leave before re-centering.
  await point(page, 'html', 0.5, 0.5, 0)
  await page.waitForTimeout(250)
  await point(page, 'html')
  await expect(page.locator('.camera-guide')).toBeHidden()
  await point(page, 'canvas', 485 / 1200, 245 / 720)
  await expect(page.getByRole('status')).toContainText('Đã ngắm')
  await point(page, 'canvas', 485 / 1200, 245 / 720, 1, 'silk')
  await expect(button(page, 'Chơi lại')).toBeVisible()
  await button(page, 'Thoát').click()
  expect(await page.evaluate(() => localStorage.getItem('edunova.v1'))).toBeNull()
})

test('hand picks the adventure, undoes a detour and rescues the right chick first', async ({ page, hasTouch }) => {
  test.skip(hasTouch || !!process.env.PREVIEW_BASE, 'Synthetic hand needs the dev server')
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await prepare(page)
  await button(page, '6–8 tuổi').click()
  await button(page, 'Chơi ngay').click()
  await enableHere(page)
  await point(page, 'html')
  await expect(page.locator('.camera-guide')).toBeHidden()
  await page.waitForTimeout(850)
  await expect(button(page, 'Biệt đội Tơ')).toBeVisible()

  async function hold(id: string) {
    const selector = `[data-hand="${id}"]`
    await expect(page.locator(selector)).toBeVisible()
    await point(page, selector)
  }
  await hold('silk')
  await hold('levels')
  await hold('level-6')
  const status = page.getByRole('status')
  await expect(status).toContainText('Còn 5 sợi')
  let shots = 0
  async function fire(x: number, y: number) {
    await point(page, 'canvas', x / 1200, y / 720)
    await expect(status).toContainText('Đã ngắm')
    await point(page, 'canvas', x / 1200, y / 720, 1, 'silk')
    await expect(status).toContainText(`Đã bắn ${++shots} lần`)
  }
  await fire(125, 255)
  await hold('undo')
  await expect(status).toContainText('Còn 5 sợi')
  await fire(490, 290)
  await fire(1070, 350)
  await fire(1050, 115)
  await fire(715, 340)
  await fire(640, 120)
  await expect(button(page, 'Chơi lại')).toBeVisible()
  await button(page, 'Thoát').click()
  await expect(page.locator('html')).toHaveAttribute('data-video', 'ended')
  await expect(page.locator('[data-toy="silk"]')).toHaveAttribute('data-star', 'fresh')
})

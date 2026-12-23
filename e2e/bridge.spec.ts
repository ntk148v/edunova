import { expect, test, type Page } from '@playwright/test'
import { button, choose, enableHere, point, prepare } from './hand-fixture'

// Board map (1200 x 720 scene units):
// - Bridge slots 0–5 sit at y 330, x 285, 411, 537, 663, 789, 915.
// - Free play: eight planks on the mat at y 555, x 110 + 140 j: circle, square, triangle, star, repeated.
// - Challenge: the mat holds the loose planks at y 555, centred on x 600 with 170 between them
//   (two: 515, 685; three: 430, 600, 770; four: 345, 515, 685, 855).
//   Each new bridge in a visit is the next round, which turns the pieces.
//   1st bridge, Màn 1 (AB, slot 5): square 515 (fits), circle 685.
//   2nd bridge, Màn 2 (AB, slots 4–5): triangle 430 (slot 5), star 600, square 770 (slot 4).
//   3rd bridge, Màn 3 (AAB): tam giác, tam giác, ngôi sao, tam giác, then slots 4–5.
//   1st bridge, Màn 5 (repair, slots 1 and 3): square 345 (slot 1), circle 515 (slot 3), triangle 685, star 855.
//   2nd bridge, Màn 6 (mirror, slots 3–5): triangle 345 (slot 4), square 515 (slot 5), circle 685, star 855 (slot 3).
const saved = (page: Page) => page.evaluate(() =>
  JSON.parse(localStorage.getItem('edunova.v1') ?? '{}').results ?? [])
const result = (outcome: string) => ({ game: 'bridge', task: 'pattern', skill: 'patterns', outcome })

function playAt(page: Page, touch: boolean) {
  const canvas = page.locator('canvas')
  return async (x: number, y: number) => {
    const rect = (await canvas.boundingBox())!
    const position = { x: x * rect.width / 1200, y: y * rect.height / 720 }
    if (touch) await canvas.tap({ position })
    else await canvas.click({ position })
  }
}

async function open(page: Page) {
  await choose(page, 'Cây cầu sắc màu')
  await expect(page.getByRole('status')).toContainText('Chơi tự do. Cầu còn trống', { timeout: 12000 })
}

// Hold a hand shape over a board point long enough to count as stable.
async function hand(page: Page, x: number, y: number, pose: 'open' | 'closed') {
  await point(page, 'canvas', x / 1200, y / 720, 1, pose)
  await page.waitForTimeout(250)
}

test('free planks swap and return, a helped first level still moves on, then levels 2 and 3', async ({ page, hasTouch }) => {
  await page.goto('./')
  const hit = playAt(page, hasTouch)
  const status = page.getByRole('status')
  await open(page)
  await hit(110, 555)
  await expect(status).toContainText('Đang cầm miếng gỗ hình tròn')
  await hit(285, 330)
  await expect(status).toContainText('Cầu có 1 miếng gỗ')
  // A square dropped on the full slot swaps the circle back to the mat.
  await hit(250, 555)
  await hit(285, 330)
  await expect(status).toContainText('Cầu có 1 miếng gỗ')
  await hit(285, 330)
  await expect(status).toContainText('Đang cầm miếng gỗ hình vuông')
  await hit(600, 150)
  await expect(status).toContainText('Cầu còn trống')
  expect(await saved(page)).toEqual([])

  const heading = page.getByRole('heading', { level: 1 })
  await button(page, 'Thử thách').click()
  await expect(heading).toContainText('Màn 1/6')
  await expect(status).toContainText('Cầu: tròn, vuông, tròn, vuông, tròn, ô trống')
  await expect(status).toContainText('Còn 1 ô trống')
  await hit(685, 555)
  await hit(915, 330)
  await expect(status).toContainText('Miếng hình tròn chưa hợp')
  expect(await saved(page)).toEqual([])
  await hit(515, 555)
  await hit(915, 330)
  await expect(status).toContainText('Vịt con qua cầu')
  expect(await saved(page)).toEqual([result('helped')])

  // A helped success moves on too: never an easier bridge after help.
  await button(page, 'Màn tiếp').click()
  await expect(heading).toContainText('Màn 2/6')
  await expect(status).toContainText('Cầu: vuông, tam giác, vuông, tam giác, ô trống, ô trống')
  await hit(770, 555)
  await hit(789, 330)
  await hit(430, 555)
  await hit(915, 330)
  await expect(status).toContainText('Vịt con qua cầu')
  // The store keeps only the latest result per game and task, the same task at every level.
  expect(await saved(page)).toEqual([result('independent')])

  await button(page, 'Màn tiếp').click()
  await expect(heading).toContainText('Màn 3/6')
  await expect(status).toContainText('Cầu: tam giác, tam giác, ngôi sao, tam giác, ô trống, ô trống')
})

test('the level picker opens a repair bridge, then a mirrored one with its own hint', async ({ page, hasTouch }) => {
  await page.goto('./')
  const hit = playAt(page, hasTouch)
  const status = page.getByRole('status')
  const heading = page.getByRole('heading', { level: 1 })
  await open(page)
  await button(page, 'Chọn màn').click()
  await button(page, 'Màn 5').click()
  await expect(heading).toContainText('Màn 5/6')
  await expect(status).toContainText('Cầu: tròn, ô trống, tam giác, ô trống, vuông, tam giác')
  await expect(status).toContainText('Còn 2 ô trống')
  // A wrong plank in an inner hole goes home and the faint plank shows what fits there.
  await hit(685, 555)
  await hit(411, 330)
  await expect(status).toContainText('Miếng hình tam giác chưa hợp')
  await hit(345, 555)
  await hit(411, 330)
  await expect(status).toContainText('Còn 1 ô trống')
  await hit(515, 555)
  await hit(663, 330)
  await expect(status).toContainText('Vịt con qua cầu')
  expect(await saved(page)).toEqual([result('helped')])

  await button(page, 'Màn tiếp').click()
  await expect(heading).toContainText('Màn 6/6')
  await expect(status).toContainText('soi gương')
  await expect(status).toContainText('Cầu: vuông, tam giác, ngôi sao, ô trống, ô trống, ô trống')
  // Repeating the left half is wrong here: the star mirrors the star, not the square.
  await hit(515, 555)
  await hit(663, 330)
  await expect(status).toContainText('Miếng hình vuông chưa hợp')
  for (const [x, slot] of [[855, 663], [345, 789], [515, 915]] as const) {
    await hit(x, 555)
    await hit(slot, 330)
  }
  await expect(status).toContainText('Vịt con qua cầu')
  expect(await saved(page)).toEqual([result('helped')])
  // The last level offers a fresh mirrored bridge, never a level 7.
  await button(page, 'Chơi lại').click()
  await expect(heading).toContainText('Màn 6/6')
  await expect(status).toContainText('Còn 3 ô trống')
})

test('a mouse drags a plank onto the bridge', async ({ page, hasTouch }) => {
  test.skip(hasTouch, 'Touch play uses tap and tap in the test above')
  await page.goto('./')
  await open(page)
  await button(page, 'Thử thách').click()
  const status = page.getByRole('status')
  await expect(status).toContainText('Còn 1 ô trống')
  const rect = (await page.locator('canvas').boundingBox())!
  const at = (x: number, y: number) => [rect.x + x * rect.width / 1200, rect.y + y * rect.height / 720] as const
  await page.mouse.move(...at(515, 555))
  await page.mouse.down()
  await expect(status).toContainText('Đang cầm miếng gỗ hình vuông')
  await page.mouse.move(...at(915, 330), { steps: 10 })
  await page.mouse.up()
  await expect(button(page, 'Màn tiếp')).toBeVisible()
  expect(await saved(page)).toEqual([result('independent')])
})

test('a fist carries a plank across, and a pause returns the next one without scoring', async ({ page, hasTouch }) => {
  test.skip(hasTouch || !!process.env.PREVIEW_BASE, 'Synthetic detector uses the dev server on laptop')
  test.setTimeout(45000)
  await prepare(page)
  await open(page)
  await button(page, 'Thử thách').click()
  await enableHere(page)
  await point(page, 'html')
  await expect(button(page, 'Tạm dừng')).toBeEnabled()
  const status = page.getByRole('status')
  await hand(page, 515, 555, 'open')
  await hand(page, 515, 555, 'closed')
  await expect(status).toContainText('Đang cầm miếng gỗ hình vuông')
  // A fist carries over the water and past the other slots without dropping.
  for (const [x, y] of [[640, 470], [760, 400], [860, 360]] as const) {
    await point(page, 'canvas', x / 1200, y / 720, 1, 'closed')
    await page.waitForTimeout(180)
  }
  await expect(status).toContainText('Đang cầm miếng gỗ hình vuông')
  await hand(page, 915, 330, 'closed')
  await hand(page, 915, 330, 'open')
  await expect(button(page, 'Màn tiếp')).toBeVisible()
  expect(await saved(page)).toEqual([result('independent')])

  await point(page, '[data-hand=next]')
  await expect(status).toContainText('Còn 2 ô trống')
  await hand(page, 430, 555, 'open')
  await hand(page, 430, 555, 'closed')
  await expect(status).toContainText('Đang cầm miếng gỗ hình tam giác')
  // A second hand pauses at once: the plank goes back and nothing is judged.
  await point(page, 'canvas', 915 / 1200, 330 / 720, 2, 'closed')
  await expect(status).not.toContainText('Đang cầm')
  await expect(status).toContainText('Còn 2 ô trống')
  await button(page, 'Tắt camera').click()
  await expect(page.locator('html')).toHaveAttribute('data-video', 'ended')
  const hit = playAt(page, false)
  await hit(430, 555)
  await hit(915, 330)
  await hit(770, 555)
  await hit(789, 330)
  // The interrupted bridge is never scored and offers the same level again.
  await expect(button(page, 'Chơi lại')).toBeVisible()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Màn 2/6')
  expect(await saved(page)).toEqual([result('independent')])
})

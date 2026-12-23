import { expect, test, type Page } from '@playwright/test'
import { button, enable, point, prepare } from './hand-fixture'

const titles = {
  picnic: 'Bữa tiệc thỏ con', bubbles: 'Bong bóng sắc màu', house: 'Ngôi nhà hình khối',
  bridge: 'Cây cầu sắc màu', music: 'Dàn nhạc tí hon',
}

type Seed = { game: string; task: string; outcome: 'independent' | 'helped' | 'incomplete' }

async function seed(page: Page, results: Seed[], path = './') {
  await page.goto(path)
  await page.evaluate(results => localStorage.setItem('edunova.v1', JSON.stringify({
    version: 1, settings: { volume: 1, family: false },
    results: results.map(item => ({ skill: 'x', ...item })),
  })), results)
  await page.reload()
}

const meter = (page: Page, stars: number) => page.getByRole('img', { name: `Bé có ${stars} trên 5 ngôi sao` })
const map = (page: Page) => page.getByRole('heading', { level: 1, name: 'Hộp đồ chơi' })
const saved = (page: Page) => page.evaluate(() =>
  JSON.parse(localStorage.getItem('edunova.v1') ?? '{}').results ?? [])

test('a new player sees five open games on the road, the picnic first, and a locked night sky', async ({ page }) => {
  await page.goto('./')
  await button(page, 'Chơi ngay').click()
  await expect(map(page)).toBeVisible()
  const toys = page.locator('.toy-chest button')
  await expect(toys).toHaveCount(5)
  await expect(toys.first()).toHaveAccessibleName(titles.picnic)
  for (const [id, title] of Object.entries(titles)) {
    await expect(page.locator(`.toy-chest [data-hand=${id}]`)).toHaveAccessibleName(title)
    await expect(button(page, title)).toBeEnabled()
  }
  await expect(meter(page, 0)).toBeVisible()
  await expect(page.locator('.bonus[data-state=locked]')).toBeVisible()
  await expect(page.locator('.toy-chest .bonus')).toHaveCount(0)
  await expect(button(page, 'Bầu trời đêm')).toHaveCount(0)
})

test('one star per finished toy opens a firefly night that survives reload and clears with progress', async ({ page }) => {
  // Any finished picnic task earns the picnic star; free play and unfinished rounds never do.
  await seed(page, [
    { game: 'bubbles', task: 'count', outcome: 'independent' },
    { game: 'bubbles', task: 'count', outcome: 'helped' },
    { game: 'house', task: 'free', outcome: 'independent' },
    { game: 'bridge', task: 'pattern', outcome: 'incomplete' },
    { game: 'picnic', task: 'spare', outcome: 'helped' },
  ])
  await button(page, 'Chơi ngay').click()
  await expect(meter(page, 2)).toBeVisible()
  await expect(page.locator('.toy-chest button')).toHaveCount(5)
  await expect(page.locator('.toy-chest [data-star]')).toHaveCount(2)
  for (const title of [titles.picnic, titles.bubbles]) {
    await expect(button(page, title)).toHaveAccessibleDescription('Đã nhận ngôi sao')
    await expect(button(page, title)).toHaveAttribute('data-star', 'earned')
  }
  await expect(page.locator('.toy-chest [data-next]')).toHaveAccessibleName(titles.house)

  await button(page, 'Bầu trời đêm').click()
  await expect(page.locator('main')).toHaveAttribute('data-night', 'true')
  const fireflies = page.locator('.fireflies .firefly')
  await expect(fireflies).toHaveCount(3)
  for (const name of ['Đom đóm trầm', 'Đom đóm vừa', 'Đom đóm cao']) {
    await button(page, name).click()
    await button(page, name).click()
  }
  await expect(page.locator('.firefly span[data-lit]')).toHaveCount(3)
  // All five games stay open at night, apart from the bonus.
  await expect(page.locator('.toy-chest button')).toHaveCount(5)
  for (const title of Object.values(titles)) await expect(button(page, title)).toBeEnabled()
  await expect(page.locator('.toy-chest .firefly')).toHaveCount(0)
  await button(page, 'Trời sáng').click()
  await expect(page.locator('main')).not.toHaveAttribute('data-night')
  await button(page, 'Bầu trời đêm').click()
  await expect(fireflies).toHaveCount(3)

  // The bonus is earned, not saved: reload keeps it, and leaving the map ends the night.
  await page.reload()
  await button(page, 'Chơi ngay').click()
  await expect(meter(page, 2)).toBeVisible()
  await expect(button(page, 'Bầu trời đêm')).toBeVisible()
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual(['edunova.v1'])

  await button(page, 'Quay lại').click()
  await button(page, 'Phụ huynh').click()
  await expect(page.getByText('Chưa chơi')).toHaveCount(4)
  await button(page, 'Xóa tiến trình').click()
  await button(page, 'Xác nhận xóa').click()
  await expect(page.getByText('Chưa chơi')).toHaveCount(7)
  await button(page, 'Quay lại').click()
  await button(page, 'Chơi ngay').click()
  await expect(meter(page, 0)).toBeVisible()
  await expect(button(page, 'Bầu trời đêm')).toHaveCount(0)
  await expect(page.locator('.bonus[data-state=locked]')).toBeVisible()
})

test('play opens the map, a picnic success earns a star there, and the next game starts from the map', async ({ page, hasTouch }) => {
  test.setTimeout(45000)
  await page.goto('./')
  const status = page.getByRole('status')
  await button(page, 'Chơi ngay').click()
  await expect(map(page)).toBeVisible()
  await expect(page.locator('.toy-chest button')).toHaveCount(5)
  await expect(page.locator('.toy-chest [data-next]')).toHaveAccessibleName(titles.picnic)
  await button(page, titles.picnic).click()
  await expect(status).toContainText('Giỏ còn 1 củ', { timeout: 12000 })
  const canvas = page.locator('canvas')
  const tap = async (x: number, y: number) => {
    const rect = (await canvas.boundingBox())!
    const position = { x: x * rect.width / 1200, y: y * rect.height / 720 }
    if (hasTouch) await canvas.tap({ position })
    else await canvas.click({ position })
  }
  // Free play first, then level 1: one carrot to each of two plates and the bell.
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Con mời Bông ăn cà rốt nhé!')
  await button(page, 'Thử thách').click()
  await expect(status).toContainText('Giỏ còn 2 củ')
  for (const x of [360, 840]) {
    await tap(132, 565)
    await tap(x, 533)
  }
  await tap(1068, 610)
  await expect(button(page, 'Màn tiếp')).toBeVisible()
  expect(await saved(page)).toEqual([{ game: 'picnic', task: 'pair', skill: 'one-to-one', outcome: 'independent' }])

  // Thoát returns straight to the map, with no tip in the way, and greets the new star.
  await button(page, 'Thoát').click()
  await expect(canvas).toHaveCount(0)
  await expect(map(page)).toBeVisible()
  await expect(button(page, 'Đóng gợi ý')).toHaveCount(0)
  await expect(page.getByText('Ngôi sao mới!')).toBeVisible()
  await expect(meter(page, 1)).toBeVisible()
  await expect(button(page, titles.picnic)).toHaveAttribute('data-star', 'fresh')
  await expect(page.locator('.toy-chest [data-next]')).toHaveAccessibleName(titles.bubbles)

  // The next game opens from the map and its exit comes back to the map too.
  await button(page, titles.bubbles).click()
  await expect(status).toContainText('Chơi tự do', { timeout: 12000 })
  await button(page, 'Thoát').click()
  await expect(map(page)).toBeVisible()
  await expect(meter(page, 1)).toBeVisible()
  await expect(page.getByText('Ngôi sao mới!')).toHaveCount(0)

  // Quay lại goes home, and the parent corner still lists all seven activities.
  await button(page, 'Quay lại').click()
  await expect(page.getByRole('heading', { level: 1, name: 'Chơi cùng Bông' })).toBeVisible()
  await button(page, 'Phụ huynh').click()
  await expect(page.locator('.parents dl > div')).toHaveCount(7)
  await expect(page.getByText('Tự làm', { exact: true })).toHaveCount(1)
  await expect(page.getByText('Chưa chơi')).toHaveCount(6)
})

test('?pilot plays the picnic directly and exits home with the family tip', async ({ page }) => {
  await page.goto('./?pilot')
  await expect(page.getByRole('heading', { level: 1, name: titles.picnic })).toBeVisible()
  await button(page, 'Chơi ngay').click()
  await expect(page.getByRole('status')).toContainText('Giỏ còn 1 củ', { timeout: 12000 })
  await expect(map(page)).toHaveCount(0)
  // The pilot keeps its forced demo: no free play and no level choice.
  await expect(button(page, 'Thử thách')).toHaveCount(0)
  await expect(button(page, 'Chọn màn')).toHaveCount(0)
  await button(page, 'Thoát').click()
  await expect(page.getByText(/bốn chiếc khăn/)).toBeVisible()
  await button(page, 'Đóng gợi ý').click()
  await expect(page.getByText(/bốn chiếc khăn/)).toBeHidden()
  await expect(button(page, 'Chơi ngay')).toBeVisible()
  await expect(button(page, 'Hộp đồ chơi')).toHaveCount(0)
})

test('?pilot keeps the picnic alone even with stars saved', async ({ page }) => {
  await seed(page, [{ game: 'music', task: 'echo', outcome: 'independent' }], './?pilot')
  await expect(button(page, 'Hộp đồ chơi')).toHaveCount(0)
  await expect(button(page, 'Bầu trời đêm')).toHaveCount(0)
  await button(page, 'Phụ huynh').click()
  await expect(page.getByText('Chưa chơi')).toHaveCount(3)
})

for (const viewport of [{ width: 320, height: 568 }, { width: 568, height: 320 }, { width: 1280, height: 800 }]) {
  test(`map stops fit ${viewport.width}x${viewport.height} without overlap or a stop in the middle`, async ({ page }) => {
    await page.setViewportSize(viewport)
    await seed(page, [{ game: 'house', task: 'circle', outcome: 'helped' }])
    await button(page, 'Chơi ngay').click()
    for (const night of [false, true]) {
      if (night) await button(page, 'Bầu trời đêm').click()
      const boxes = await page.locator('.toy-chest button, .welcome-bar button, .journey-foot :is(button, p), .toy-room h1')
        .evaluateAll(nodes => nodes.map(node => {
          const { left, top, right, bottom } = node.getBoundingClientRect()
          return {
            name: node.textContent, left, top, right, bottom,
            button: node.tagName === 'BUTTON', stop: node.closest('.toy-chest') !== null,
          }
        }))
      for (const box of boxes) {
        expect(box.left, box.name!).toBeGreaterThanOrEqual(0)
        expect(box.top, box.name!).toBeGreaterThanOrEqual(0)
        expect(box.right, box.name!).toBeLessThanOrEqual(viewport.width)
        expect(box.bottom, box.name!).toBeLessThanOrEqual(viewport.height)
        if (box.button) {
          expect(box.right - box.left, box.name!).toBeGreaterThanOrEqual(44)
          expect(box.bottom - box.top, box.name!).toBeGreaterThanOrEqual(44)
        }
      }
      expect(boxes.filter(box => box.stop)).toHaveLength(5)
      for (const [index, a] of boxes.entries()) {
        for (const b of boxes.slice(index + 1)) {
          if (!a.stop && !b.stop) continue
          const apart = a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top
          expect(apart, `${a.name} / ${b.name}`).toBe(true)
        }
      }
      const middle = await page.evaluate(() =>
        document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest('button') ?? null)
      expect(middle).toBeNull()
    }
  })
}

test('a hand resting in the middle picks nothing, then plays the fireflies with a 650 ms hold', async ({ page, hasTouch }) => {
  test.skip(hasTouch || !!process.env.PREVIEW_BASE, 'Synthetic detector uses the dev server on laptop')
  await prepare(page)
  await page.evaluate(() => localStorage.setItem('edunova.v1', JSON.stringify({
    version: 1, settings: { volume: 0, family: false },
    results: [{ game: 'bridge', task: 'pattern', skill: 'patterns', outcome: 'independent' }],
  })))
  await page.reload()
  await enable(page)
  await point(page, 'html')
  await expect(button(page, 'Tạm dừng')).toBeEnabled()
  await page.waitForTimeout(1500)
  await expect(page.locator('canvas')).toHaveCount(0)
  await expect(map(page)).toBeVisible()

  await point(page, '[data-hand=night]')
  await expect(page.locator('main')).toHaveAttribute('data-night', 'true', { timeout: 4000 })
  // A selection latches until the hand passes over empty space, as a real hand does between targets.
  await point(page, 'html')
  await page.waitForTimeout(150)
  await point(page, '[data-hand=firefly-1]')
  await expect(page.locator('[data-hand=firefly-1] span[data-lit]')).toHaveCount(1, { timeout: 4000 })

  // Neighbouring lights leave real space between them, so a hand can glide to the next one.
  const [one, two] = [(await page.locator('[data-hand=firefly-1]').boundingBox())!, (await page.locator('[data-hand=firefly-2]').boundingBox())!]
  const gap = two.x - (one.x + one.width)
  expect(gap).toBeGreaterThanOrEqual(24)
  await point(page, '[data-hand=firefly-1]', 1 + gap / 2 / one.width, 0.5)
  await page.waitForTimeout(150)
  await point(page, '[data-hand=firefly-2]')
  await expect(page.locator('[data-hand=firefly-2] span[data-lit]')).toHaveCount(1, { timeout: 4000 })
  await point(page, 'html')
  await button(page, 'Trời sáng').click()
  await expect(page.locator('main')).not.toHaveAttribute('data-night')
  await button(page, 'Quay lại').click()
  await expect(page.locator('html')).toHaveAttribute('data-video', 'ended')
})

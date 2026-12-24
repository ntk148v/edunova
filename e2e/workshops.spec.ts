import { expect, test, type Page } from '@playwright/test'
import { button, enableHere, point, prepare } from './hand-fixture'

function controls(page: Page, tall: boolean) {
  const hit = async (x: number, y: number) => {
    const r = (await page.locator('canvas').boundingBox())!
    const px = r.x + (r.width * x) / 1200
    const py = r.y + (r.height * y) / (tall ? 1500 : 720)
    if (tall) await page.touchscreen.tap(px, py)
    else await page.mouse.click(px, py)
  }
  const click = (name: string) => button(page, name).click()
  return { hit, click, status: page.getByRole('status') }
}

const rail = [[1], [1], [4, 1, 1], [3, 0, 1, 4], [1, 1, 5, 6, 2, 3], [4, 0, 1, 1, 5, 9, 10, 6]]
const garden = [[0], [0, 3], [0, 0, 2], [1, 1, 2, 4], [0, 2, 2, 4, 4, 5], [0, 0, 2, 3, 3, 5, 5]]

for (const [game, title] of [
  ['rail', 'Kỹ sư nhí'],
  ['words', 'Đảo chữ bí mật'],
  ['garden', 'Hạt mầm thức giấc'],
] as const) {
  test(
    game + ' plays all six rounds, replays, and returns to the shared map',
    async ({ page, hasTouch: tall }) => {
      test.setTimeout(90000)
      if (tall) await page.setViewportSize({ width: 320, height: 568 })
      await page.emulateMedia({ reducedMotion: 'reduce' })
      const { hit, click, status } = controls(page, tall)
      await page.goto('./')
      await click('6–8 tuổi')
      await click('Chơi ngay')
      await expect(page.locator('[data-toy]')).toHaveCount(7)
      await click(title)
      await click('Thử thách')
      for (let n = 1; n <= 6; n++) {
        await expect(page.locator('h1')).toContainText('Màn ' + n + '/6')
        if (game === 'rail') {
          const cols = n < 5 ? 3 : 4,
            rows = n === 4 || n === 6 ? 3 : 2
          const size = tall ? Math.min(245, 886 / cols) : Math.min(207, 500 / rows)
          const rotate = (i: number) =>
            hit(
              600 + ((i % cols) - (cols - 1) / 2) * size,
              (tall ? 674 : 285) + (Math.floor(i / cols) - (rows - 1) / 2) * size,
            )
          const go = () => (tall ? hit(852, 1308) : hit(880, 631))
          if (n === 1) {
            await go()
            await expect(status).toContainText('Ray chưa nối')
          }
          if (n === 4) {
            await rotate(4)
            await rotate(4)
            await go()
            await expect(status).toContainText('Còn thiếu sao')
            for (let i = 0; i < 2; i++) await (tall ? hit(274, 1308) : hit(325, 631))
          }
          for (const i of rail[n - 1]!) await rotate(i)
          await go()
        } else if (game === 'garden') {
          const rows = n < 5 ? 2 : 3,
            cols = n < 4 ? 2 : 3
          const dx = tall ? 282 : 219,
            dy = tall ? 260 : 180
          const x = (tall ? 735 : 562) - ((cols - 1) * dx) / 2,
            top = tall ? 151 : 84
          const water = (i: number) => (i < rows ? hit(x - dx, top + dy * (1 + i)) : hit(x + (i - rows) * dx, top))
          if (n === 1) {
            await water(1)
            await expect(page.locator('h1')).toContainText('Thừa nước')
            await (tall ? hit(859, 1315) : hit(1023, 485))
          }
          for (const i of garden[n - 1]!) await water(i)
        } else {
          const info = await status.innerText()
          const target = info.split('Tranh. ')[1]!.split('.')[0]!.replace(', ', '')
          const letters = info.split('Khay. ')[1]!.split('.')[0]!.split(', ')
          const cols = tall ? Math.min(4, letters.length) : letters.length
          const pick = (i: number) => {
            const row = Math.floor(i / cols),
              count = Math.min(cols, letters.length - row * cols)
            return hit(
              600 + ((i % cols) - (count - 1) / 2) * (tall ? 264 : Math.min(194, 1130 / cols)),
              tall ? 860 + row * 213 : 463,
            )
          }
          const check = () => (tall ? hit(854, 1335) : hit(810, 625))
          if (n === 1) {
            await hit(600, tall ? 252 : 124)
            await expect(page.locator('h1')).toContainText('Đây là từ “lá”.')
            await pick(0)
            await pick(1)
            await check()
            await expect(page.locator('h1')).toContainText('Chưa khớp')
            await pick(0)
            await pick(1)
          }
          for (const letter of target) {
            const i = letters.indexOf(letter)
            expect(i).toBeGreaterThanOrEqual(0)
            await pick(i)
            letters[i] = ''
          }
          await check()
        }
        await click(n === 6 ? 'Chơi lại' : 'Màn tiếp')
      }
      await expect(page.locator('h1')).toContainText('Màn 6/6')
      if (game === 'words') await expect(status).toContainText('lá, sen')
      await click('Thoát')
      await expect(page.locator('[data-star=fresh] .stop-name')).toHaveText(title)
      await expect(page.getByLabel('Bé có 1 trên 7 ngôi sao')).toBeVisible()
      await expect(page.locator('[data-toy]')).toHaveCount(7)
      await expect(button(page, 'Thám tử Nova')).toBeVisible()
    },
  )
}

test('a free roll cannot finish a challenge started during its animation', async ({ page, hasTouch }) => {
  test.skip(hasTouch)
  const { click, hit, status } = controls(page, false)
  await page.goto('./?ky-su')
  await expect(button(page, 'Thử thách')).toBeVisible()
  await hit(600, 298)
  await hit(880, 631)
  await expect(status).toContainText('Bi đang lăn')
  await click('Thử thách')
  await page.waitForTimeout(2100)
  await expect(status).toContainText('Đã xoay 0 lần')
  await expect(button(page, 'Màn tiếp')).toBeHidden()
  await hit(600, 182)
  await hit(880, 631)
  await expect(button(page, 'Màn tiếp')).toBeVisible()
})

test('one hand waters a row and earns the garden star', async ({ page, hasTouch }) => {
  test.skip(hasTouch || !!process.env.PREVIEW_BASE, 'Detector fixture needs the dev server')
  await prepare(page, './?hat-mam')
  await button(page, 'Thử thách').click()
  await enableHere(page)
  await point(page, 'html')
  await expect(page.locator('.camera-guide')).toBeHidden()
  await point(page, 'canvas', 233.5 / 1200, 264 / 720)
  await expect(button(page, 'Màn tiếp')).toBeVisible()
  await button(page, 'Thoát').click()
  await expect(page.locator('html')).toHaveAttribute('data-video', 'ended')
  await expect(page.locator('[data-toy=garden]')).toHaveAttribute('data-star', 'fresh')
})

for (const night of [false, true]) {
  test(`seven stops fit around the camera center by ${night ? 'night' : 'day'}`, async ({ page }) => {
    await page.goto('./')
    if (night) {
      await page.evaluate(() => localStorage.setItem('edunova.v1', JSON.stringify({
        version: 1, settings: { volume: 0, family: false },
        results: [{ game: 'garden', task: 'water', skill: 'reasoning', outcome: 'independent' }],
      })))
      await page.reload()
    }
    await button(page, '6–8 tuổi').click()
    await button(page, 'Chơi ngay').click()
    if (night) await button(page, 'Bầu trời đêm').click()
    const stops = page.locator('[data-toy]')
    await expect(stops).toHaveCount(7)
    for (const [width, height] of [
      [320, 480],
      [320, 568],
      [360, 540],
      [480, 320],
      [568, 320],
      [820, 1180],
      [1200, 900],
    ] as const) {
      await page.setViewportSize({ width, height })
      await expect
        .poll(() =>
          stops.evaluateAll((els) => {
            const rects = els.map((el) => el.getBoundingClientRect())
            return (
              document.documentElement.scrollHeight <= innerHeight &&
              !document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest('button') &&
              document.querySelector('.journey-foot')!.getBoundingClientRect().bottom <= innerHeight &&
              rects.every(
                (r, i) =>
                  r.width >= 44 && r.height >= 44 &&
                  r.top >= 0 && r.bottom <= document.querySelector('.journey-foot')!.getBoundingClientRect().top &&
                  r.left >= 0 &&
                  r.right <= innerWidth &&
                  rects
                    .slice(0, i)
                    .every((b) => b.bottom <= r.top || r.bottom <= b.top || b.right <= r.left || r.right <= b.left),
              )
            )
          }),
        )
        .toBe(true)
    }
  })
}

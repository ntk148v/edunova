import { expect, test, type Page } from '@playwright/test'
import { button, enableHere, point, prepare } from './hand-fixture'

const traits: Record<string, string[]> = {
  Cầu: ['Bông', 'Gà', 'Trâu'],
  Chuông: ['Bông', 'Gà', 'Vịt lớn'],
  Lá: ['Bông', 'Trâu', 'Ếch'],
}

function controls(page: Page, touch: boolean) {
  const click = (name: string) => button(page, name).click()
  const status = page.getByRole('status')
  const faces = async () => (await status.innerText()).split('ngang. ')[1]!.split('.')[0]!.split(', ')
  const hit = async (x: number, y: number) => {
    const rect = (await page.locator('canvas').boundingBox())!
    const px = rect.x + (rect.width * x) / 1200
    const py = rect.y + (rect.height * y) / (touch ? 1500 : 720)
    if (touch) await page.touchscreen.tap(px, py)
    else await page.mouse.click(px, py)
  }
  const face = (i: number, count: number) => {
    const offset = Math.floor(i / 2) - (count / 2 - 1) / 2
    return touch
      ? hit(i % 2 ? 909 : 291, 752 + 322 * offset)
      : hit(i % 2 ? 1033 : 167, 356 + offset * (count === 4 ? 301 : 231))
  }
  const question = (i: number, n: number) =>
    touch
      ? hit(600 + (i - (n - 1) / 2) * 290, 1370)
      : hit(n === 1 ? 600 : 475 + 250 * (i % 2), n < 3 ? 512 : i < 2 ? 418 : 605)
  const back = () => (touch ? hit(1080, 126) : hit(752, 270))
  return { click, status, faces, face, question, back, hit }
}

test('deduce all six friends by the clues alone and earn just one star', async ({ page, hasTouch }) => {
  test.setTimeout(60000)
  if (hasTouch) await page.setViewportSize({ width: 320, height: 568 })
  const { click, status, faces, face, question, hit } = controls(page, hasTouch)
  await page.goto('./')
  await click('6–8 tuổi')
  await click('Chơi ngay')
  await click('Thám tử Nova')
  await expect(status).toContainText('Đang hỏi về Bông')
  await hit(600, hasTouch ? 1370 : 563)
  await expect(status).toContainText('Chuông có')
  await face(1, 2)
  await hit(600, hasTouch ? 1370 : 563)
  await expect(status).toContainText('Chuông không')
  expect(await page.evaluate(() => localStorage.length)).toBe(0)
  await click('Thử thách')
  const decks = [
    ['Chuông'],
    ['Chuông', 'Lá'],
    ['Chuông', 'Lá'],
    ['Cầu', 'Chuông', 'Lá'],
    ['Cầu', 'Chuông', 'Lá'],
    ['Cầu', 'Chuông', 'Lá', 'Ếch'],
  ]
  for (const [level, deck] of decks.entries()) {
    await expect(page.locator('h1')).toContainText('Màn ' + (level + 1) + '/6')
    const order = await faces()
    const visible = new Set(order)
    // Level 4 needs a balanced first split. Bridge alone can leave three with just one question.
    for (const name of level === 3 ? ['Chuông', 'Lá'] : deck) {
      if (visible.size === 1) break
      const yes = traits[name]!
      if ([...visible].every((f) => yes.includes(f)) || [...visible].every((f) => !yes.includes(f))) continue
      await question(deck.indexOf(name), deck.length)
      await expect(status).toContainText(name)
      const matches = (await status.innerText()).includes(name + ' có')
      for (const f of visible) {
        if (yes.includes(f) !== matches) {
          await face(order.indexOf(f), order.length)
          visible.delete(f)
        }
      }
    }
    expect(visible.size).toBe(1)
    await expect(page.locator('h1')).toContainText('Chọn bạn còn lại')
    const friend = [...visible][0]!
    await face(order.indexOf(friend), order.length)
    await expect(status).toContainText('Tìm thấy ' + friend)
    await click(level === 5 ? 'Chơi lại' : 'Màn tiếp')
  }
  await expect(status).toContainText('Còn 3 câu')
  await click('Thoát')
  await expect(page.locator('[data-toy=detective]')).toHaveAttribute('data-star', 'fresh')
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('edunova.v1')!))
  expect(saved.results).toEqual([
    { game: 'detective', task: 'deduce', skill: 'deduction', outcome: 'independent' },
  ])
})

test('review, undo, try again, and rotate after exit', async ({ page, hasTouch }) => {
  const errors: Error[] = []
  page.on('pageerror', (e) => errors.push(e))
  if (hasTouch) await page.setViewportSize({ width: 390, height: 844 })
  const { click, status, faces, face, question, back } = controls(page, hasTouch)
  await page.goto('./?tham-tu')
  await click('Chọn màn')
  await click('Màn 2')
  const order = await faces()
  await face(0, 2)
  await question(0, 2)
  await expect(page.locator('h1')).toContainText('Chưa loại')
  await back()
  await expect(status).toContainText('Còn 1 câu')
  await question(1, 2)
  const snapshot = await status.innerText()
  const match = order.indexOf(snapshot.includes('Lá có') ? 'Bông' : 'Gà')
  await question(1, 2)
  await face(match, 2)
  await expect(page.locator('h1')).toContainText('Giữ lại')
  await face(match, 2)
  await expect(page.locator('h1')).toContainText('So sánh')
  await face(1 - match, 2)
  await back()
  expect(await faces()).toEqual(order)
  await question(1, 2)
  expect(await status.innerText()).toBe(snapshot)
  await click('Thoát')
  expect(new URL(page.url()).searchParams.has('tham-tu')).toBe(false)
  await page.setViewportSize(hasTouch ? { width: 568, height: 320 } : { width: 390, height: 844 })
  await click('Thám tử Nova')
  await expect(status).toContainText('Chơi tự do')
  expect(errors).toEqual([])
  expect(await page.evaluate(() => localStorage.length)).toBe(0)
  await page.goto('./?pilot&tham-tu')
  await expect(page.locator('h1')).toHaveText('Bữa tiệc thỏ con')
})

test('one hold asks once, losing the hand keeps the clue and prevents scoring', async ({ page, hasTouch }) => {
  test.skip(hasTouch || !!process.env.PREVIEW_BASE, 'Detector fixture needs the dev server')
  await prepare(page, './?tham-tu')
  const { click, status, faces, face } = controls(page, false)
  await click('Thử thách')
  const order = await faces()
  await enableHere(page)
  await point(page, 'html')
  await expect(page.locator('.camera-guide')).toBeHidden()
  await point(page, 'canvas', 0.5, 512 / 720)
  await expect(status).toContainText('Chuông')
  const clue = await status.innerText()
  await page.waitForTimeout(1000)
  expect(await status.innerText()).toBe(clue)
  await point(page, 'canvas', 0.5, 0.5, 0)
  await expect(page.locator('.camera-guide')).toBeVisible()
  expect(await status.innerText()).toBe(clue)
  await click('Tắt camera')
  const match = order.indexOf(clue.includes('Chuông có') ? 'Bông' : 'Trâu')
  await face(1 - match, 2)
  await face(match, 2)
  await expect(button(page, 'Chơi lại')).toBeVisible()
  await click('Thoát')
  await expect(page.locator('[data-star]')).toHaveCount(0)
  expect(await page.evaluate(() => localStorage.length)).toBe(0)
})

test('finish with one hand, leaving the flipped card does not pick the answer', async ({ page, hasTouch }) => {
  test.skip(hasTouch || !!process.env.PREVIEW_BASE, 'Detector fixture needs the dev server')
  await prepare(page)
  const { click, status, faces } = controls(page, false)
  await click('6–8 tuổi')
  await click('Chơi ngay')
  await enableHere(page)
  await point(page, 'html')
  await expect(page.locator('.camera-guide')).toBeHidden()
  await point(page, '[data-hand=detective]')
  await expect(button(page, 'Thử thách')).toBeVisible()
  await point(page, '[data-hand=next]')
  await expect(status).toContainText('Còn 1 câu')
  const order = await faces()
  await point(page, 'canvas', 0.5, 512 / 720)
  await expect(status).toContainText('Chuông')
  const match = order.indexOf((await status.innerText()).includes('Chuông có') ? 'Bông' : 'Trâu')
  const hold = (i: number) => point(page, 'canvas', (i ? 1033 : 167) / 1200, 356 / 720)
  await hold(1 - match)
  await expect(page.locator('h1')).toContainText('Chọn bạn còn lại')
  await page.waitForTimeout(900)
  await expect(status).toContainText('úp')
  await hold(match)
  await expect(button(page, 'Màn tiếp')).toBeVisible()
  await click('Thoát')
  await expect(page.locator('html')).toHaveAttribute('data-video', 'ended')
  await expect(page.locator('[data-toy=detective]')).toHaveAttribute('data-star', 'fresh')
})

test('the map fits four stops on short phones, with room to center the camera', async ({ page }) => {
  await page.goto('./')
  await button(page, '6–8 tuổi').click()
  await button(page, 'Chơi ngay').click()
  const stops = page.locator('[data-toy]')
  await expect(stops).toHaveCount(4)
  for (const [width, height] of [
    [320, 568],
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
            !document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.closest('button') &&
            document.querySelector('.journey-foot')!.getBoundingClientRect().bottom <= innerHeight &&
            rects.every(
              (r, i) =>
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

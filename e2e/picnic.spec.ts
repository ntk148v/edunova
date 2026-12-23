import { expect, test, type Page } from '@playwright/test'
import { button, choose, enableHere, point as palm, prepare } from './hand-fixture'

// ?pilot keeps the original family trial: a forced demo, then pair, spare and share with Chơi tiếp.
test('?pilot keeps the forced demo and the same board across pointer modes', async ({ page, hasTouch }) => {
  await page.goto('./?pilot')
  const play = page.getByRole('button', { name: 'Chơi ngay' })
  const status = page.getByRole('status')
  const canvas = page.locator('canvas')
  const point = async (x: number, y: number) => {
    const rect = (await canvas.boundingBox())!
    return { x: rect.x + x * rect.width / 1200, y: rect.y + y * rect.height / 720 }
  }
  const tap = async (x: number, y: number) => {
    const p = await point(x, y)
    if (hasTouch) await page.touchscreen.tap(p.x, p.y)
    else await page.mouse.click(p.x, p.y)
  }
  const session = await page.context().newCDPSession(page)
  const drag = async (x: number, y: number, endX: number, endY: number, resize = false) => {
    const start = await point(x, y)
    const end = await point(endX, endY)
    if (hasTouch) {
      await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] })
      await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [end] })
    } else {
      await page.mouse.move(start.x, start.y)
      await page.mouse.down()
      await page.mouse.move(end.x, end.y, { steps: 6 })
    }
    if (resize) {
      await page.setViewportSize({ width: 1050, height: 870 })
      await expect(status).not.toContainText('Đang cầm')
    }
    if (hasTouch) await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    else await page.mouse.up()
  }

  await play.click()
  await expect(status).toContainText('Giỏ còn 1 củ', { timeout: 12000 })
  await expect(button(page, 'Chọn màn')).toHaveCount(0)
  await drag(132, 565, 600, 533)
  await expect(status).toContainText('Đĩa 1 có 1 củ')
  const bell = () => tap(1068, 610)
  const next = page.getByRole('button', { name: 'Chơi tiếp' })
  await bell()
  await next.click()
  await expect(status).toContainText('Giỏ còn 2 củ')
  await tap(96, 565)
  await tap(360, 533)
  await expect(status).toContainText('Đĩa 1 có 1 củ')
  await drag(132, 565, 840, 533, true)
  await expect(status).toContainText('Giỏ còn 1 củ')
  await drag(132, 565, 360, 533)
  await bell()
  await expect(status).toContainText('Đĩa 1 có 2 củ')
  await expect(next).toBeHidden()
  await tap(190, 165)
  await expect(status).toContainText('Nova')
  await expect(status).toContainText('Đĩa 1 có 2 củ')
  await drag(320, 533, 840, 533)
  await expect(status).toContainText('Đĩa 2 có 1 củ')
  await drag(840, 533, 132, 625)
  await expect(status).toContainText('Giỏ còn 1 củ')
  await drag(132, 565, 840, 533)
  await bell()
  await expect(page.getByRole('button', { name: 'Chơi lại' })).toBeVisible()

  // Thoát goes home with the family tip; the picnic starts again from the demo.
  await page.getByRole('button', { name: 'Thoát' }).click()
  await expect(canvas).toHaveCount(0)
  await button(page, 'Đóng gợi ý').click()
  await play.click()
  await expect(status).toContainText('Giỏ còn 1 củ', { timeout: 12000 })
  await expect(canvas).toHaveCount(1)
  await drag(132, 565, 600, 533)
  await expect(status).toContainText('Đĩa 1 có 1 củ')
})

test('?pilot: a cancelled drag leaves the board intact through spare and equal sharing', async ({ page, hasTouch }) => {
  await page.addInitScript(() => {
    const play = HTMLAudioElement.prototype.play
    HTMLAudioElement.prototype.play = function () {
      if (this.src.endsWith('/picnic/bell.wav')) performance.mark('picnic.bell')
      return play.call(this)
    }
  })
  const bellHints = () => page.evaluate(() => performance.getEntriesByName('picnic.bell').length)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./?pilot')
  await page.getByRole('button', { name: 'Chơi ngay' }).click()
  const status = page.getByRole('status')
  await expect(status).toContainText('Giỏ còn 1 củ', { timeout: 12000 })
  const canvas = page.locator('canvas')
  const pick = async (x: number, y: number) => {
    const rect = (await canvas.boundingBox())!
    const position = { x: x * rect.width / 1200, y: y * rect.height / 720 }
    if (hasTouch) await canvas.tap({ position })
    else await canvas.click({ position })
  }
  const place = async (x: number, y: number) => {
    await pick(132, 565)
    await pick(x, y)
  }
  const next = async () => {
    await pick(1068, 610)
    await page.getByRole('button', { name: 'Chơi tiếp' }).click()
  }
  const afterDemo = await bellHints()
  await place(600, 533)
  expect(await bellHints()).toBe(afterDemo + 1)
  await next()
  await place(360, 533)
  await pick(132, 565)
  await expect(status).toContainText('Đang cầm')
  await canvas.dispatchEvent('pointercancel')
  await pick(840, 533)
  await expect(status).toContainText('Giỏ còn 1 củ')
  await place(840, 533)
  expect(await bellHints()).toBe(afterDemo + 2)
  await next()
  const beforeSpare = await bellHints()
  await place(600, 576)
  await place(960, 460)
  await place(240, 460)
  await expect(status).toContainText('Giỏ còn 1 củ')
  expect(await bellHints()).toBe(beforeSpare)
  await next()
  for (const x of [384, 816, 816, 384]) await place(x, 547)
  await expect(status).toContainText('Đĩa 1 có 2 củ. Đĩa 2 có 2 củ')
  await pick(1068, 610)
  await expect(page.getByRole('button', { name: 'Chơi lại' })).toBeVisible()
})

// Normal play: free play first, then six levels with the plate layouts of the pilot rounds.
// Plates (1200 × 720): two friends at x 360/840 y 533; three friends at (240, 461), (600, 576), (960, 461);
// two sharing friends at x 384/816 y 547. The basket carrot is picked at (132, 565), the bell is at (1068, 610),
// and Nova floats at (190, 165), or at (178, 108) when three friends sit down.
const pair = [[360, 533], [840, 533]] as const
const trio = [[240, 461], [600, 576], [960, 461]] as const
const sharing = [[384, 547], [816, 547]] as const
const bell = [1068, 610] as const

type Spot = readonly [number, number]
type Saved = { game: string; task: string; skill: string; outcome: string }

const results = (page: Page) => page.evaluate(() =>
  (JSON.parse(localStorage.getItem('edunova.v1') ?? '{}').results ?? []) as Saved[])
    .then(list => list.sort((a, b) => a.task.localeCompare(b.task)))
const result = (task: string, outcome: string) =>
  ({ game: 'picnic', task, skill: task === 'share' ? 'equal-sharing' : 'one-to-one', outcome })

async function board(page: Page, hasTouch: boolean) {
  // Record every voice file the page asks for, whether or not the browser may play it.
  await page.addInitScript(() => {
    const played: string[] = []
    Object.assign(window, { played })
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () {
      played.push(new URL(this.src, location.href).pathname)
      return play.call(this)
    }
  })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./')
  await choose(page, 'Bữa tiệc thỏ con')
  const canvas = page.locator('canvas')
  const tap = async ([x, y]: Spot) => {
    const rect = (await canvas.boundingBox())!
    const position = { x: x * rect.width / 1200, y: y * rect.height / 720 }
    if (hasTouch) await canvas.tap({ position })
    else await canvas.click({ position })
  }
  /** Carry `each` carrots from the basket to every plate, then ring the bell. */
  const serve = async (plates: readonly Spot[], each: number) => {
    for (const plate of plates) {
      for (let i = 0; i < each; i += 1) {
        await tap([132, 565])
        await tap(plate)
      }
    }
    await tap(bell)
  }
  const played = () => page.evaluate(() => (window as unknown as { played: string[] }).played)
  const heading = page.getByRole('heading', { level: 1 })
  // Every visit starts in free play with its own prompt.
  await expect(heading).toHaveText('Con mời Bông ăn cà rốt nhé!', { timeout: 12000 })
  return { tap, serve, played, status: page.getByRole('status'), heading }
}

test('free play is never done, Nova switches cleanly to level 1, and levels 1 to 3 move on even after help', async ({ page, hasTouch }) => {
  test.setTimeout(60000)
  const { tap, serve, played, status, heading } = await board(page, hasTouch)
  // Free play starts at once with one carrot and one plate. No demo is forced.
  await expect(status).toContainText('Giỏ còn 1 củ', { timeout: 12000 })
  await expect(button(page, 'Thử thách')).toBeVisible()
  await expect(button(page, 'Chọn màn')).toBeVisible()
  await expect.poll(played).toContainEqual(expect.stringMatching(/\/picnic\/free\.wav$/))
  expect((await played()).some(path => path.endsWith('/picnic/demo.wav'))).toBe(false)
  // The bell celebrates a fed friend, but free play stays open and unscored.
  await serve([[600, 533]], 1)
  await expect(status).toContainText('Đĩa 1 có 1 củ')
  await page.waitForTimeout(500)
  await expect(button(page, 'Thử thách')).toBeVisible()
  await expect(button(page, 'Màn tiếp')).toHaveCount(0)
  expect(await results(page)).toEqual([])
  // The carrot can go back to the basket, so Nova has something to show.
  await tap([600, 529])
  await tap([132, 625])
  await expect(status).toContainText('Đĩa 1 có 0 củ. Giỏ còn 1 củ')

  // Nova shows on demand. Starting the challenge mid-hint gives a clean level 1 that Nova never touches.
  await tap([190, 165])
  await expect(status).toContainText('Nova')
  await button(page, 'Thử thách').click()
  await expect(heading).toContainText('Màn 1/6')
  await expect(status).toContainText('Đĩa 1 có 0 củ. Đĩa 2 có 0 củ. Giỏ còn 2 củ')
  await page.waitForTimeout(4500)
  await expect(status).toContainText('Đĩa 1 có 0 củ. Đĩa 2 có 0 củ. Giỏ còn 2 củ')
  await expect.poll(played).toContainEqual(expect.stringMatching(/\/picnic\/pair\.wav$/))
  await serve(pair, 1)
  await expect(button(page, 'Màn tiếp')).toBeVisible()
  expect(await results(page)).toEqual([result('pair', 'independent')])

  // Level 2: three friends, three carrots. Nova's help counts, and the child still moves on.
  await button(page, 'Màn tiếp').click()
  await expect(heading).toContainText('Màn 2/6')
  await expect(status).toContainText('Giỏ còn 3 củ')
  await tap([178, 108])
  await expect(status).toContainText('Nova')
  await expect(status).toContainText('Giỏ còn 3 củ', { timeout: 8000 })
  await serve(trio, 1)
  await expect(button(page, 'Màn tiếp')).toBeVisible()
  expect(await results(page)).toEqual([result('pair', 'helped')])

  // Level 3: three friends, four carrots, one left in the basket. Ringing too early asks again.
  await button(page, 'Màn tiếp').click()
  await expect(heading).toContainText('Màn 3/6')
  await expect(status).toContainText('Giỏ còn 4 củ')
  await tap(bell)
  await expect(button(page, 'Màn tiếp')).toHaveCount(0)
  await serve(trio, 1)
  await expect(status).toContainText('Giỏ còn 1 củ')
  await expect(button(page, 'Màn tiếp')).toBeVisible()
  expect(await results(page)).toEqual([result('pair', 'helped'), result('spare', 'independent')])

  // Leaving mid-level records nothing and keeps the finished results.
  await button(page, 'Màn tiếp').click()
  await expect(heading).toContainText('Màn 4/6')
  await tap([132, 565])
  await tap(sharing[0])
  await button(page, 'Thoát').click()
  expect(await results(page)).toEqual([result('pair', 'helped'), result('spare', 'independent')])
})

test('Chọn màn returns a held carrot, opens level 4 from free play, then level 6 from a finished level', async ({ page, hasTouch }) => {
  test.setTimeout(60000)
  const { tap, serve, status, heading } = await board(page, hasTouch)
  await expect(status).toContainText('Giỏ còn 1 củ', { timeout: 12000 })
  await tap([132, 565])
  await expect(status).toContainText('Đang cầm cà rốt')
  await button(page, 'Chọn màn').click()
  await expect(page.getByRole('dialog', { name: 'Chọn màn' })).toBeVisible()
  // The header is inert under the picker, so read the summary by its class.
  const summary = page.locator('.play-summary')
  await expect(summary).not.toContainText('Đang cầm')
  await expect(summary).toContainText('Giỏ còn 1 củ')
  await button(page, 'Màn 4').click()

  // Level 4: two friends share four carrots, two each.
  await expect(heading).toContainText('Màn 4/6')
  await expect(status).toContainText('Giỏ còn 4 củ')
  await expect(button(page, 'Chọn màn')).toHaveCount(0)
  await serve(sharing, 2)
  await expect(status).toContainText('Đĩa 1 có 2 củ. Đĩa 2 có 2 củ')
  await expect(button(page, 'Màn tiếp')).toBeVisible()
  expect(await results(page)).toEqual([result('share', 'independent')])

  // Level 5: five carrots, two each, one stays in the basket. Three on one plate is not fair.
  await button(page, 'Màn tiếp').click()
  await expect(heading).toContainText('Màn 5/6')
  await expect(status).toContainText('Giỏ còn 5 củ')
  for (const plate of [sharing[0], sharing[0], sharing[0], sharing[1]]) {
    await tap([132, 565])
    await tap(plate)
  }
  await tap(bell)
  await expect(button(page, 'Màn tiếp')).toHaveCount(0)
  // Move the outer carrot of the three on plate 1 over to plate 2.
  await tap([322, 548])
  await tap(sharing[1])
  await expect(status).toContainText('Đĩa 1 có 2 củ. Đĩa 2 có 2 củ. Giỏ còn 1 củ')
  await tap(bell)
  await expect(button(page, 'Màn tiếp')).toBeVisible()

  // Between levels the picker can jump ahead. Level 6: three friends share six carrots, two each.
  await button(page, 'Chọn màn').click()
  await button(page, 'Màn 6').click()
  await expect(heading).toContainText('Màn 6/6')
  await expect(status).toContainText('Giỏ còn 6 củ')
  await serve(trio, 2)
  await expect(status).toContainText('Đĩa 1 có 2 củ. Đĩa 2 có 2 củ. Đĩa 3 có 2 củ. Giỏ còn 0 củ')
  await expect(button(page, 'Chơi lại')).toBeVisible()
  expect(await results(page)).toEqual([result('share', 'independent')])
  await button(page, 'Chơi lại').click()
  await expect(heading).toContainText('Màn 6/6')
  await expect(status).toContainText('Giỏ còn 6 củ')
})

test('an interrupted level is not scored and offers the same level again', async ({ page, hasTouch }) => {
  test.skip(hasTouch || !!process.env.PREVIEW_BASE, 'Synthetic detector uses the dev server on laptop')
  await prepare(page)
  await choose(page, 'Bữa tiệc thỏ con')
  await button(page, 'Thử thách').click()
  const heading = page.getByRole('heading', { level: 1 })
  await expect(heading).toContainText('Màn 1/6')
  await enableHere(page)
  await palm(page, 'html')
  await expect(button(page, 'Tạm dừng')).toBeEnabled()
  await button(page, 'Tạm dừng').click()
  await button(page, 'Tắt camera').click()
  const canvas = page.locator('canvas')
  const rect = (await canvas.boundingBox())!
  for (const [x, y] of [[132, 565], [360, 533], [132, 565], [840, 533], bell] as const) {
    await canvas.click({ position: { x: x * rect.width / 1200, y: y * rect.height / 720 } })
  }
  await expect(button(page, 'Chơi lại')).toBeVisible()
  await expect(heading).toContainText('Màn 1/6')
  expect(await results(page)).toEqual([])
  await button(page, 'Chơi lại').click()
  await expect(heading).toContainText('Màn 1/6')
  await expect(page.getByRole('status')).toContainText('Giỏ còn 2 củ')
})

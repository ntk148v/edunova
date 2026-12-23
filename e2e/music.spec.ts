import { expect, test, type Page } from '@playwright/test'
import { aim, button, choose, enable, point, prepare } from './hand-fixture'

const saved = (page: Page) => page.evaluate(() =>
  JSON.parse(localStorage.getItem('edunova.v1') ?? '{}').results ?? [])

// Board coordinates (1200×720) of the three drums and of the sign that replays the example.
const drums: Record<string, { x: number, y: number }> = {
  'Trâu': { x: 250, y: 410 }, 'Ếch': { x: 600, y: 410 }, 'Gà': { x: 950, y: 410 },
}
const sign = { x: 130, y: 150 }

function playAt(page: Page, touch: boolean) {
  const canvas = page.locator('canvas')
  return async ({ x, y }: { x: number, y: number }) => {
    const rect = (await canvas.boundingBox())!
    const position = { x: x * rect.width / 1200, y: y * rect.height / 720 }
    if (touch) await canvas.tap({ position })
    else await canvas.click({ position })
  }
}

/** Wait until Nova has played the example and read the order to play from the status. */
async function turn(page: Page, length: number, reverse = false) {
  const status = page.getByRole('status')
  // The example starts after the spoken instruction(s) end. The scene falls back after 8 s per cue at most.
  await expect(status).toContainText(reverse ? 'Lượt của con: gõ ngược từ cuối về đầu: ' : 'Lượt của con', { timeout: 25000 })
  const names = /Lượt của con: gõ (?:ngược từ cuối về đầu: )?(.+?)\. Đã gõ/.exec((await status.textContent())!)![1]!.split(', ')
  expect(names).toHaveLength(length)
  names.forEach((name, i) => {
    expect(Object.keys(drums)).toContain(name)
    if (i > 0) expect(name).not.toBe(names[i - 1])
  })
  return names
}

const open = async (page: Page) => {
  await choose(page, 'Dàn nhạc tí hon')
  await expect(page.getByRole('status')).toContainText('Chơi tự do', { timeout: 12000 })
}

/** The example Nova plays, read from the status while it plays. */
async function example(page: Page, length: number) {
  const status = page.getByRole('status')
  await expect(status).toContainText(`Nghe mẫu ${length} tiếng: `)
  return /Nghe mẫu \d+ tiếng: ([^.]+)/.exec((await status.textContent())!)![1]!.trim().split(', ')
}

test('free play, a helped level 1 that still moves on, then level 2 with three beats', async ({ page, hasTouch }) => {
  // Several rounds, each waiting for the spoken instruction and the example.
  test.setTimeout(60000)
  await page.goto('./')
  const hit = playAt(page, hasTouch)
  const status = page.getByRole('status')
  const heading = page.getByRole('heading', { level: 1 })
  await open(page)
  await hit(drums['Trâu']!)
  await hit(drums['Gà']!)
  await expect(status).toContainText('Đã gõ 2 tiếng trống')
  await hit({ x: 600, y: 120 })
  await expect(status).toContainText('Đã gõ 2 tiếng trống')

  await button(page, 'Thử thách').click()
  await expect(heading).toContainText('Màn 1/6')
  await expect(status).toContainText('Nghe mẫu 2 tiếng')
  // Taps while Nova plays the example change nothing.
  await hit(drums['Ếch']!)
  let names = await turn(page, 2)
  await expect(status).toContainText('Đã gõ 0/2')

  // A wrong drum keeps the step and shows help.
  const wrong = Object.keys(drums).find(name => name !== names[0])!
  await hit(drums[wrong]!)
  await expect(status).toContainText(`Gợi ý: gõ trống ${names[0]} đang sáng`)
  await expect(status).toContainText('Đã gõ 0/2')
  expect(await saved(page)).toEqual([])

  // The sign plays the example again, then the child continues.
  await hit(sign)
  await expect(status).toContainText('Nghe mẫu 2 tiếng')
  expect(await turn(page, 2)).toEqual(names)
  await hit(drums[names[0]!]!)
  await expect(status).toContainText('Đã gõ 1/2')
  await hit(drums[names[1]!]!)
  await expect(status).toContainText('Đúng rồi!')
  expect(await saved(page)).toEqual([{ game: 'music', task: 'echo', skill: 'listening', outcome: 'helped' }])
  // No auto-advance. A helped success still moves on, only when the child asks.
  await expect(button(page, 'Màn tiếp')).toBeVisible()
  await expect(status).toContainText('Đúng rồi!')
  await expect(heading).toContainText('Màn 1/6')

  await button(page, 'Màn tiếp').click()
  await expect(heading).toContainText('Màn 2/6')
  names = await turn(page, 3)
  for (const [i, name] of names.entries()) {
    await hit(drums[name]!)
    if (i < 2) await expect(status).toContainText(`Đã gõ ${i + 1}/3`)
  }
  await expect(status).toContainText('Đúng rồi! Con đã gõ lại đủ 3 tiếng')
  expect((await saved(page)).at(-1)).toEqual({ game: 'music', task: 'echo', skill: 'listening', outcome: 'independent' })
  await expect(button(page, 'Màn tiếp')).toBeVisible()
})

test('the picker opens a backwards level, then the six-beat last level that replays', async ({ page, hasTouch }) => {
  test.setTimeout(60000)
  await page.goto('./')
  const hit = playAt(page, hasTouch)
  const status = page.getByRole('status')
  const heading = page.getByRole('heading', { level: 1 })
  await open(page)
  await button(page, 'Chọn màn').click()
  await button(page, 'Màn 4').click()
  await expect(heading).toContainText('Màn 4/6')
  const heard = await example(page, 4)
  let names = await turn(page, 4, true)
  // Backwards: from the last beat to the first, and the first tap always differs from the example.
  expect(names).toEqual([...heard].reverse())
  expect(names[0]).not.toBe(heard[0])
  expect(new Set(names).size).toBe(3)

  // Playing it forwards is a mistake. The step stays and the right drum lights up.
  await hit(drums[heard[0]!]!)
  await expect(status).toContainText(`Gợi ý: gõ trống ${names[0]} đang sáng`)
  await expect(status).toContainText('Đã gõ 0/4')
  for (const [i, name] of names.entries()) {
    await hit(drums[name]!)
    if (i < 3) await expect(status).toContainText(`Đã gõ ${i + 1}/4`)
  }
  await expect(status).toContainText('Đúng rồi! Con đã gõ lại đủ 4 tiếng')
  expect(await saved(page)).toEqual([{ game: 'music', task: 'echo', skill: 'listening', outcome: 'helped' }])
  await expect(button(page, 'Màn tiếp')).toBeVisible()

  // From a finished round the picker jumps straight to the last level.
  await button(page, 'Chọn màn').click()
  await button(page, 'Màn 6').click()
  await expect(heading).toContainText('Màn 6/6')
  names = await turn(page, 6, true)
  for (let i = 1; i < names.length; i++) expect(names[i]).not.toBe(names[i - 1])
  for (const [i, name] of names.entries()) {
    await hit(drums[name]!)
    if (i < 5) await expect(status).toContainText(`Đã gõ ${i + 1}/6`)
  }
  await expect(status).toContainText('Đúng rồi! Con đã gõ lại đủ 6 tiếng')
  expect((await saved(page)).at(-1)).toEqual({ game: 'music', task: 'echo', skill: 'listening', outcome: 'independent' })
  await expect(button(page, 'Chơi lại')).toBeVisible()
})

test('the fingertip plays drums, a pause during the example never sticks and skips scoring', async ({ page, hasTouch }) => {
  test.skip(hasTouch || !!process.env.PREVIEW_BASE, 'Synthetic detector uses the dev server on laptop')
  test.setTimeout(60000)
  await prepare(page)
  await enable(page)
  await point(page, 'html')
  await expect(button(page, 'Tạm dừng')).toBeEnabled()
  await point(page, '[data-hand=music]')
  const status = page.getByRole('status')
  await expect(status).toContainText('Chơi tự do', { timeout: 12000 })
  // Fingertip on the frog drum with the palm below it on the mat.
  const tip = async ({ x, y }: { x: number, y: number }) =>
    aim(page, 'canvas', x / 1200, y / 720, { x: x / 1200, y: (y + 150) / 720 })
  await tip(drums['Ếch']!)
  await expect(status).toContainText('Đã gõ 1 tiếng trống')
  // An open palm resting on a drum never plays it.
  await point(page, 'canvas', drums['Gà']!.x / 1200, drums['Gà']!.y / 720)
  await page.waitForTimeout(800)
  await expect(status).toContainText('Đã gõ 1 tiếng trống')

  // Buttons keep the palm hold.
  await point(page, '[data-hand=next]')
  await expect(status).toContainText('Nghe mẫu 2 tiếng')
  await button(page, 'Tạm dừng').click()
  await expect(status).toContainText('Mẫu đang dừng')
  // Take the turn again from the centre, then the fingertip on the sign replays the example.
  await point(page, 'html')
  await expect(button(page, 'Tạm dừng')).toBeEnabled()
  await tip(sign)
  await expect(status).toContainText('Nghe mẫu 2 tiếng')
  const names = await turn(page, 2)
  await tip(drums[names[0]!]!)
  await expect(status).toContainText('Đã gõ 1/2')
  await tip(drums[names[1]!]!)
  await expect(status).toContainText('Đúng rồi!')
  // The interrupted round is never scored.
  expect(await saved(page)).toEqual([])
  await expect(button(page, 'Chơi lại')).toBeVisible()
  await button(page, 'Thoát').click()
  await expect(page.locator('html')).toHaveAttribute('data-video', 'ended')
})

test('a hand lost during the first example starts a new round from the sign that can earn the star', async ({ page, hasTouch }) => {
  test.skip(hasTouch || !!process.env.PREVIEW_BASE, 'Synthetic detector uses the dev server on laptop')
  test.setTimeout(60000)
  await prepare(page)
  await enable(page)
  await point(page, 'html')
  await expect(button(page, 'Tạm dừng')).toBeEnabled()
  await point(page, '[data-hand=music]')
  const status = page.getByRole('status')
  await expect(status).toContainText('Chơi tự do', { timeout: 12000 })
  await point(page, '[data-hand=next]')
  await expect(status).toContainText('Nghe mẫu 2 tiếng')
  // The child lowers the hand while only listening.
  await page.evaluate(() => Object.assign(window, { palms: [] }))
  await expect(status).toContainText('Chạm vào loa để bắt đầu lượt mới')
  await expect(button(page, 'Tạm dừng')).toBeDisabled()
  // Take the turn again. Only the sign starts the new round: a drum does nothing.
  await point(page, 'html')
  await expect(button(page, 'Tạm dừng')).toBeEnabled()
  const tip = async ({ x, y }: { x: number, y: number }) =>
    aim(page, 'canvas', x / 1200, y / 720, { x: x / 1200, y: (y + 150) / 720 })
  await tip(drums['Ếch']!)
  await page.waitForTimeout(600)
  await expect(status).toContainText('bắt đầu lượt mới')
  await tip(sign)
  await expect(status).toContainText('Nghe mẫu 2 tiếng')
  const names = await turn(page, 2)
  await tip(drums[names[0]!]!)
  await expect(status).toContainText('Đã gõ 1/2')
  await tip(drums[names[1]!]!)
  await expect(status).toContainText('Đúng rồi!')
  // The fresh round counts. The abandoned one never does.
  expect(await saved(page)).toEqual([{ game: 'music', task: 'echo', skill: 'listening', outcome: 'independent' }])
})

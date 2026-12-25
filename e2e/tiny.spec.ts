import { expect, test, type Page } from '@playwright/test'
import { button } from './hand-fixture'

/** Scene units to page pixels. Wide scenes are 1200 × 720, tall ones 1200 × 1500. */
async function at(page: Page, x: number, y: number, tall = false) {
  const r = (await page.locator('canvas').boundingBox())!
  return { x: r.x + (r.width * x) / 1200, y: r.y + (r.height * y) / (tall ? 1500 : 720) }
}

async function tap(page: Page, x: number, y: number, tall = false) {
  const p = await at(page, x, y, tall)
  await page.mouse.click(p.x, p.y)
}

const taps = (page: Page) => page.locator('canvas').evaluate(c => Number((c as HTMLCanvasElement).dataset.taps ?? 0))
const lastTap = (page: Page) => page.locator('canvas').evaluate(c => (c as HTMLCanvasElement).dataset.lastTap)

/** Put several fingers down in one touchstart, then lift them all. */
async function touch(page: Page, points: [number, number][]) {
  const client = await page.context().newCDPSession(page)
  const touchPoints = await Promise.all(points.map(async ([x, y], id) => ({ ...(await at(page, x, y)), id })))
  await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints })
  await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
}

type Title = 'Ú òa' | 'Chạm bạn kêu'

type Place = 'Nông trại' | 'Đại dương' | 'Nhà mình' | 'Rừng xanh'

async function start(page: Page, game: Title, place: Place = 'Nông trại') {
  await button(page, '1–3 tuổi').click()
  await button(page, 'Chơi ngay').click()
  await button(page, game).click()
  await button(page, place).click()
  await button(page, 'Bắt đầu').click()
}

async function open(page: Page, game: Title, place: Place = 'Nông trại') {
  await start(page, game, place)
  await expect(page.getByRole('status')).toHaveText(`${game} ở ${place}`)
}

test('toddler farm peekaboo plays with taps and never touches storage', async ({ page }) => {
  const vision: string[] = []
  page.on('request', r => { if (r.url().includes('/vision/')) vision.push(r.url()) })
  await page.addInitScript(() => {
    (window as unknown as { cameraCalls: number }).cameraCalls = 0
    navigator.mediaDevices.getUserMedia = async () => {
      (window as unknown as { cameraCalls: number }).cameraCalls += 1
      throw new Error('no camera in the toddler group')
    }
  })
  await page.goto('./')
  const before = await page.evaluate(() => JSON.stringify({ ...localStorage }))
  await open(page, 'Ú òa')
  await expect(page.getByRole('button', { name: /camera/i })).toHaveCount(0)
  // A held finger must not select text or open the long-press menu anywhere on the play screen.
  expect(await page.locator('.tiny-play').evaluate(e => getComputedStyle(e).userSelect)).toBe('none')
  await tap(page, 240, 450)
  await expect.poll(() => lastTap(page)).toBe('hide-straw')
  await tap(page, 600, 450)
  await expect.poll(() => lastTap(page)).toBe('hide-barn')
  await page.waitForTimeout(700)
  await tap(page, 240, 450)
  await expect.poll(() => taps(page)).toBe(3)
  expect(await lastTap(page)).toBe('hide-straw')
  expect(await page.evaluate(() => JSON.stringify({ ...localStorage }))).toBe(before)
  expect(await page.evaluate(() => (window as unknown as { cameraCalls: number }).cameraCalls)).toBe(0)
  expect(vision).toEqual([])
})

test('the sea hides its friends behind seaweed, a shell and a rock', async ({ page }) => {
  await page.goto('./')
  await open(page, 'Ú òa', 'Đại dương')
  for (const [x, id] of [[240, 'seaweed'], [600, 'shell'], [960, 'rock']] as const) {
    await tap(page, x, 450)
    await expect.poll(() => lastTap(page)).toBe('hide-' + id)
  }
})

test('the forest hides its friends behind a log, leaves and a stump, and its four friends answer', async ({ page }) => {
  const errors: string[] = []
  page.on('pageerror', e => errors.push(e.message))
  await page.goto('./')
  await open(page, 'Ú òa', 'Rừng xanh')
  for (const [x, id] of [[240, 'log'], [600, 'leaves'], [960, 'stump']] as const) {
    await tap(page, x, 450)
    await expect.poll(() => lastTap(page)).toBe('hide-' + id)
  }
  await page.goto('./')
  await open(page, 'Chạm bạn kêu', 'Rừng xanh')
  for (const [x, id] of [[180, 'elephant'], [460, 'monkey'], [740, 'tiger'], [1020, 'bear']] as const) {
    await tap(page, x, 450)
    await expect.poll(() => lastTap(page)).toBe('animal-' + id)
    await page.waitForTimeout(700)
  }
  expect(errors).toEqual([])
})

/** Record the path of every sound the page starts, and how many still sound. */
async function recordPlays(page: Page) {
  await page.addInitScript(() => {
    const w = window as unknown as { played: string[]; sounding: Set<HTMLMediaElement> }
    w.played = []
    w.sounding = new Set()
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () {
      w.played.push(new URL(this.src).pathname)
      w.sounding.add(this)
      const done = () => w.sounding.delete(this)
      for (const type of ['ended', 'pause', 'error', 'emptied']) this.addEventListener(type, done, { once: true })
      return play.call(this)
    }
  })
}
const played = (page: Page) => page.evaluate(() => (window as unknown as { played: string[] }).played)

/** The stage speaks only when quiet: wait for the intro to start and end. Needs recordPlays. */
async function quiet(page: Page) {
  await expect.poll(() => page.evaluate(() => {
    const w = window as unknown as { played: string[]; sounding: Set<HTMLMediaElement> }
    return w.played.length > 0 && w.sounding.size === 0
  }), { timeout: 15000 }).toBe(true)
}

test('opening a hide plays one line with the friend\'s name and sound', async ({ page }) => {
  await recordPlays(page)
  await page.goto('./')
  await open(page, 'Ú òa')
  // The stage speaks only when quiet: let the intro end first.
  await page.waitForTimeout(3000)
  await tap(page, 240, 450)
  await expect.poll(() => lastTap(page)).toBe('hide-straw')
  await expect.poll(async () => (await played(page)).some(p => p.endsWith('_peek.wav'))).toBe(true)
  await page.waitForTimeout(4000)
  const after = (await played(page)).slice((await played(page)).findIndex(p => p.endsWith('_peek.wav')))
  expect(after.filter(p => /\/peek\.wav$|_meet\.wav$/.test(p))).toEqual([])
})

test('a found friend answers with one line', async ({ page }) => {
  await recordPlays(page)
  await page.goto('./')
  await open(page, 'Chạm bạn kêu', 'Nhà mình')
  const spots = { dog: 180, cat: 460, rabbit: 740, bird: 1020 } as const
  for (const x of Object.values(spots)) {
    await tap(page, x, 450)
    await page.waitForTimeout(700)
  }
  let asked = ''
  await expect.poll(async () => {
    asked = (await played(page)).map(p => /(\w+)_where\.wav$/.exec(p)?.[1]).find(Boolean) ?? ''
    return asked
  }, { timeout: 15000 }).not.toBe('')
  // Let the question end: a tap during a voice still hops but stays silent.
  await page.waitForTimeout(1500)
  await tap(page, spots[asked as keyof typeof spots], 450)
  await expect.poll(async () => (await played(page)).some(p => p.endsWith(`/${asked}_found.wav`))).toBe(true)
  await page.waitForTimeout(4000)
  const all = await played(page)
  const after = all.slice(all.findIndex(p => p.endsWith(`/${asked}_found.wav`)) + 1)
  expect(after.filter(p => p.endsWith('/found.wav') || p.endsWith(`/${asked}_meet.wav`))).toEqual([])
})

const lastAct = (page: Page) => page.locator('canvas').evaluate(c => (c as HTMLCanvasElement).dataset.lastAct)
/** The sea has four friends, so they always stand fish, shark, crab, turtle. */
const CRAB = 740

test('the crab steps sideways with its clicks', async ({ page }) => {
  await recordPlays(page)
  await page.goto('./')
  await open(page, 'Chạm bạn kêu', 'Đại dương')
  await quiet(page)
  await tap(page, CRAB, 450)
  await expect.poll(() => lastTap(page)).toBe('animal-crab')
  await expect.poll(() => lastAct(page)).toBe('crab')
})

test('a muted crab still steps', async ({ page }) => {
  await page.goto('./')
  await button(page, 'Tắt âm thanh').click()
  await open(page, 'Chạm bạn kêu', 'Đại dương')
  await tap(page, CRAB, 450)
  await expect.poll(() => lastAct(page)).toBe('crab')
})

test('a farm friend has no action', async ({ page }) => {
  await recordPlays(page)
  await page.goto('./')
  await open(page, 'Chạm bạn kêu')
  await quiet(page)
  await tap(page, 180, 450)
  await expect.poll(() => taps(page)).toBe(1)
  await page.waitForTimeout(3000)
  expect(await lastAct(page)).toBeUndefined()
})

test('a second tap while the crab speaks keeps its step', async ({ page }) => {
  await recordPlays(page)
  await page.goto('./')
  await open(page, 'Chạm bạn kêu', 'Đại dương')
  await quiet(page)
  await tap(page, CRAB, 450)
  // After the 600 ms touch cooldown, before the clicks at 1138 ms.
  await page.waitForTimeout(700)
  await tap(page, CRAB, 450)
  await expect.poll(() => taps(page)).toBe(2)
  await expect.poll(() => lastAct(page)).toBe('crab')
  expect((await played(page)).filter(p => p.endsWith('/crab_meet.wav'))).toHaveLength(1)
})

test('a tap in the middle of a step still leaves the crab at home', async ({ page }) => {
  await recordPlays(page)
  await page.goto('./')
  await open(page, 'Chạm bạn kêu', 'Đại dương')
  await quiet(page)
  const a = await at(page, CRAB - 140, 270)
  const b = await at(page, CRAB + 140, 630)
  const clip = { x: a.x, y: a.y, width: b.x - a.x, height: b.y - a.y }
  const home = await page.screenshot({ clip })
  await tap(page, CRAB, 450)
  // Check every frame: the step lasts 480 ms, and the second tap must land inside it.
  await page.waitForFunction(() => document.querySelector('canvas')!.dataset.lastAct === 'crab', null, { polling: 'raf' })
  await page.waitForTimeout(80)
  await tap(page, CRAB, 450)
  await page.waitForTimeout(2500)
  expect((await page.screenshot({ clip })).equals(home)).toBe(true)
})

test('four friends at home stand in a row, and two by two when tall', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 })
  await page.goto('./')
  await open(page, 'Chạm bạn kêu', 'Nhà mình')
  for (const [x, id] of [[180, 'dog'], [460, 'cat'], [740, 'rabbit'], [1020, 'bird']] as const) {
    await tap(page, x, 450)
    await expect.poll(() => lastTap(page)).toBe('animal-' + id)
  }
  await page.setViewportSize({ width: 768, height: 1024 })
  await expect.poll(async () => {
    const r = (await page.locator('canvas').boundingBox())!
    return r.height > r.width
  }).toBe(true)
  await page.waitForTimeout(700)
  await tap(page, 870, 1060, true)
  await expect.poll(() => lastTap(page)).toBe('animal-bird')
})

test('the farm shows four different farm friends at once (smoke check; the random pick is unit-tested)', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 })
  await page.goto('./')
  await open(page, 'Chạm bạn kêu')
  const seen: string[] = []
  for (const x of [180, 460, 740, 1020]) {
    const before = await taps(page)
    await tap(page, x, 450)
    await expect.poll(() => taps(page)).toBeGreaterThan(before)
    seen.push((await lastTap(page))!)
    await page.waitForTimeout(700)
  }
  expect(new Set(seen).size).toBe(4)
  for (const id of seen) expect(['chicken', 'duck', 'cow', 'pig', 'buffalo', 'horse', 'goat'].map(a => 'animal-' + a)).toContain(id)
})

test('a muted session still answers every tap', async ({ page }) => {
  await page.goto('./')
  await button(page, 'Tắt âm thanh').click()
  await open(page, 'Chạm bạn kêu')
  await tap(page, 180, 450)
  await tap(page, 460, 450)
  await expect.poll(() => taps(page)).toBe(2)
})

test('a palm on one animal answers once', async ({ page, hasTouch }) => {
  test.skip(!hasTouch, 'needs touch')
  await page.goto('./')
  await open(page, 'Chạm bạn kêu')
  const palm: [number, number][] = [[180, 450], [140, 410], [220, 410], [150, 500], [210, 500]]
  await touch(page, palm)
  await expect.poll(() => taps(page)).toBe(1)
  await page.waitForTimeout(700)
  await touch(page, palm)
  await expect.poll(() => taps(page)).toBe(2)
  await page.waitForTimeout(700)
  await touch(page, [[180, 450], [740, 450]])
  await expect.poll(() => taps(page)).toBe(4)
})

test('a palm on a closed hide opens it once', async ({ page, hasTouch }) => {
  test.skip(!hasTouch, 'needs touch')
  await page.goto('./')
  await open(page, 'Ú òa')
  await touch(page, [[240, 450], [200, 410], [280, 410], [210, 500], [270, 500]])
  await expect.poll(() => taps(page)).toBe(1)
  await page.waitForTimeout(300)
  expect(await taps(page)).toBe(1)
})

test('a voice that never ends stops blocking the next one', async ({ page }) => {
  await page.clock.install()
  await page.addInitScript(() => {
    const w = window as unknown as { plays: number }
    w.plays = 0
    HTMLMediaElement.prototype.play = () => { w.plays += 1; return new Promise(() => {}) }
  })
  await page.goto('./')
  await open(page, 'Ú òa')
  const plays = () => page.evaluate(() => (window as unknown as { plays: number }).plays)
  await expect.poll(plays).toBe(1)
  await page.clock.runFor(7_000)
  await tap(page, 240, 450)
  await expect.poll(plays).toBeGreaterThan(1)
})

test('taps still hit the right animal after rotating', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 768 })
  await page.goto('./')
  await open(page, 'Chạm bạn kêu', 'Đại dương')
  await tap(page, 460, 450)
  await expect.poll(() => lastTap(page)).toBe('animal-shark')
  await page.setViewportSize({ width: 768, height: 1024 })
  await expect.poll(async () => {
    const r = (await page.locator('canvas').boundingBox())!
    return r.height > r.width
  }).toBe(true)
  await page.waitForTimeout(700)
  await tap(page, 330, 1060, true)
  await expect.poll(() => lastTap(page)).toBe('animal-crab')
  await page.waitForTimeout(700)
  await tap(page, 870, 520, true)
  await expect.poll(() => lastTap(page)).toBe('animal-shark')
})

test('four places fit on the map without overlap on every screen', async ({ page }) => {
  for (const [width, height] of [[1280, 800], [1180, 820], [820, 1180], [390, 844]]) {
    await page.setViewportSize({ width: width!, height: height! })
    await page.goto('./')
    await button(page, '1–3 tuổi').click()
    await button(page, 'Chơi ngay').click()
    await button(page, 'Ú òa').click()
    const stops = page.locator('.toy-chest button')
    await expect(stops).toHaveCount(4)
    const boxes = await stops.evaluateAll(els => els.map(e => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height } }))
    for (const [i, b] of boxes.entries()) {
      expect(b.x, `stop ${i} at ${width}×${height}`).toBeGreaterThanOrEqual(0)
      expect(b.y + b.h, `stop ${i} at ${width}×${height}`).toBeLessThanOrEqual(height!)
      expect(b.x + b.w, `stop ${i} at ${width}×${height}`).toBeLessThanOrEqual(width!)
      for (const c of boxes.slice(i + 1)) {
        const overlap = Math.max(0, Math.min(b.x + b.w, c.x + c.w) - Math.max(b.x, c.x)) * Math.max(0, Math.min(b.y + b.h, c.y + c.h) - Math.max(b.y, c.y))
        expect(overlap, `stops overlap at ${width}×${height}`).toBe(0)
      }
    }
    await expect(button(page, 'Rừng xanh')).toBeVisible()
  }
})

test('the toddler welcome title is as large as the other groups and Chơi ngay stays on screen', async ({ page }) => {
  for (const [width, height] of [[1280, 800], [820, 1180], [390, 844]]) {
    await page.setViewportSize({ width: width!, height: height! })
    const size: Record<string, number> = {}
    for (const age of ['3–5 tuổi', '1–3 tuổi']) {
      await page.goto('./')
      await button(page, age).click()
      size[age] = await page.locator('.welcome-title').evaluate(e => parseFloat(getComputedStyle(e).fontSize))
      const play = (await button(page, 'Chơi ngay').boundingBox())!
      expect(play.y + play.height, `${age} at ${width}×${height}`).toBeLessThanOrEqual(height!)
    }
    expect(size['1–3 tuổi'], `${width}×${height}`).toBe(size['3–5 tuổi'])
  }
})

test('the play screen has the same Thoát button as every game, and it leaves at once', async ({ page }) => {
  await page.goto('./')
  await open(page, 'Ú òa')
  await expect(page.getByRole('heading', { name: 'Ai đang trốn đấy? Con chạm thử nhé!' })).toBeVisible()
  const exit = button(page, 'Thoát')
  for (const [width, height] of [[1180, 820], [1024, 768], [820, 1180], [768, 1024], [390, 844]]) {
    await page.setViewportSize({ width: width!, height: height! })
    await exit.hover({ trial: true, timeout: 2000 })
  }
  await exit.click()
  await expect(page.getByRole('heading', { name: 'Đi đâu chơi nhỉ?' })).toBeVisible()
})

test('the session ends after five minutes, even with a hanging voice, and stays locked until reload', async ({ page }) => {
  await page.clock.install()
  await page.goto('./')
  await open(page, 'Ú òa')
  // Every new voice now hangs: play() never settles and never ends.
  await page.evaluate(() => { HTMLMediaElement.prototype.play = () => new Promise(() => {}) })
  await tap(page, 240, 450)
  await page.clock.fastForward(300_000)
  await page.clock.runFor(3_500)
  await expect(page.getByRole('heading', { name: 'Con lấy khăn ú òa với mẹ nhé!' })).toBeVisible()
  await expect(button(page, 'Bắt đầu')).toHaveCount(0)
  await button(page, 'Về trang đầu').click()
  await button(page, '1–3 tuổi').click()
  await button(page, 'Chơi ngay').click()
  await expect(button(page, 'Về trang đầu')).toBeVisible()
  await button(page, 'Về trang đầu').click()
  await button(page, '3–5 tuổi').click()
  await button(page, 'Chơi ngay').click()
  await expect(page.getByRole('heading', { name: 'Hộp đồ chơi' })).toBeVisible()
  await page.reload()
  await button(page, '1–3 tuổi').click()
  await button(page, 'Chơi ngay').click()
  await expect(page.getByRole('heading', { name: 'Bé chơi gì nhỉ?' })).toBeVisible()
})

test('expiring on the tip card or while loading shows the invitation', async ({ page }) => {
  await page.clock.install()
  await page.goto('./')
  await open(page, 'Ú òa')
  // Start the clock, then go back to the tip card and wait there.
  await button(page, 'Thoát').click()
  await button(page, 'Nông trại').click()
  await expect(button(page, 'Bắt đầu')).toBeVisible()
  await page.clock.fastForward(300_000)
  await page.clock.runFor(500)
  await expect(button(page, 'Về trang đầu')).toBeVisible()

  await page.reload()
  await page.route('**/art/common/valley.png', () => {})
  await start(page, 'Chạm bạn kêu')
  await expect(page.getByRole('status')).toHaveText('Đang mở trò chơi…')
  await page.clock.fastForward(300_000)
  await page.clock.runFor(500)
  await expect(button(page, 'Về trang đầu')).toBeVisible()
})

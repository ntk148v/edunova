import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Action, Controls } from '../src/runtime/contract'
import type { Camera, Palm } from '../src/vision/camera'

// The board fills a 1200×720 window, so screen and scene coordinates match.
class Board {
  isConnected = true
  closest() { return null }
  getBoundingClientRect() { return { left: 0, top: 0, width: 1200, height: 720 } }
}

/** Camera coordinates for a screen point, undoing the mirror and the 0.1 margin. */
const camera = (x: number, y: number) => ({ x: 1 - (x / 1200 * 0.8 + 0.1), y: y / 720 * 0.8 + 0.1 })

let now = 0
let send: (palms: Palm[]) => void
let draws: { point: { x: number; y: number } | null; look?: string }[]
let selected: string[]
let actions: Action[]
let trackingAt: number | null
let resize: () => void
let swapped: Controls | null

beforeEach(() => {
  now = 0
  draws = []
  selected = []
  actions = []
  trackingAt = null
  swapped = null
  const board = new Board()
  vi.stubGlobal('HTMLCanvasElement', Board)
  vi.stubGlobal('innerWidth', 1200)
  vi.stubGlobal('innerHeight', 720)
  vi.stubGlobal('window', {
    addEventListener: (_: string, f: () => void) => { resize = f },
    removeEventListener() {},
    setTimeout: () => 0,
  })
  vi.stubGlobal('document', { elementFromPoint: () => board })
  vi.spyOn(performance, 'now').mockImplementation(() => now)
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

async function start(hitTest: Controls['hitTest'] = (x, y) => Math.hypot(x - 300, y - 300) < 80 ? 'bubble-1' : null, hold = true, extra: Partial<Controls> = {}) {
  const { connectHand } = await import('../src/input/hand')
  const controls: Controls = {
    // One bubble around (300, 300); the palm below it at (300, 420) is over nothing.
    hitTest,
    isTappable: target => target.startsWith('bubble-') || target === 'drum',
    dispatch: action => {
      actions.push(action)
      if (action.kind === 'select') selected.push(action.target)
    },
    isHolding: () => false,
    preview() {},
    next() {},
    ...extra,
  }
  const fake: Camera = { start: async frame => { send = frame }, stop() {} }
  connectHand(fake, {
    controls: () => swapped ?? controls,
    drawProgress: (point, _progress, look) => draws.push({
      point: point && { x: Math.round(point.x), y: Math.round(point.y) }, look,
    }),
    state: value => { if (value === 'tracking') trackingAt ??= now },
    ready() {},
    starting() {},
    error() {},
  })
  await Promise.resolve()
  // Hold an open palm in the center to start play.
  if (hold) for (; now <= 800; now += 33) send([{ ...camera(600, 360), pose: 'open' }])
}

function frame(pose: Palm['pose'], tip = true) {
  now += 33
  send([{ ...camera(300, 420), pose, ...tip ? { tip: camera(300, 300) } : {} }])
  return draws.at(-1)!
}

describe('connectHand fingertip aim', () => {
  it('keeps the fingertip aim through a brief uncertain flicker and never pops on it', async () => {
    await start()
    expect(frame('point')).toMatchObject({ look: 'point', point: { x: 300, y: 300 } })
    for (let i = 0; i < 4; i++) {
      expect(frame('uncertain')).toMatchObject({ look: 'point', point: { x: 300, y: 300 } })
    }
    expect(selected).toEqual([])
    // Past 150 ms of uncertain frames the aim returns to the palm.
    expect(frame('uncertain')).toMatchObject({ point: { x: 300, y: 420 } })
    expect(frame('uncertain').look).not.toBe('point')
    expect(selected).toEqual([])
  })

  it('keeps fingertip aim through a fleeting silk shape outside silk practice', async () => {
    await start()
    frame('point')
    expect(frame('silk')).toMatchObject({ look: 'point', point: { x: 300, y: 300 } })
    expect(selected).toEqual([])
  })

  it('aims with the palm at once for an open hand or a fist', async () => {
    await start()
    frame('point')
    expect(frame('open')).toMatchObject({ look: 'open', point: { x: 300, y: 420 } })
    frame('point')
    expect(frame('closed').point).toEqual({ x: 300, y: 420 })
    // An uncertain frame after a fist does not bring the fingertip back.
    expect(frame('uncertain').point).toEqual({ x: 300, y: 420 })
  })

  it('pops after steady pointing and clears the aim on a brief loss', async () => {
    await start()
    frame('point')
    frame('point')
    frame('point')
    frame('point')
    frame('point')
    expect(selected).toEqual(['bubble-1'])
    now += 33
    send([])
    // Back after the loss with an uncertain shape: the aim is the palm, not the fingertip.
    expect(frame('uncertain').point).toEqual({ x: 300, y: 420 })
    for (let i = 0; i < 10; i++) frame('point')
    expect(selected).toEqual(['bubble-1'])
  })
})

/** One frame with the palm and the fingertip at screen points. */
function at(pose: Palm['pose'], palm: [number, number], tip?: [number, number]) {
  now += 33
  send([{ ...camera(...palm), pose, ...tip ? { tip: camera(...tip) } : {} }])
  return draws.at(-1)!.point!
}

describe('connectHand aim smoothing', () => {
  it('holds a jittering palm aim steadier than the raw hand', async () => {
    await start()
    let raw = 0
    let shown = 0
    for (let i = 0; i < 40; i++) {
      const dx = i % 2 ? 5 : -5
      const dy = i % 3 ? 3 : -3
      const p = at('open', [700 + dx, 500 + dy])
      raw += Math.hypot(dx, dy)
      shown += Math.hypot(p.x - 700, p.y - 500)
    }
    expect(shown).toBeLessThan(raw * 0.6)
  })

  it('follows a fast reach with no delayed frames', async () => {
    await start()
    for (let x = 100; x <= 1100; x += 50) expect(at('open', [x, 500])).toEqual({ x, y: 500 })
  })

  it('takes the fingertip at once when pointing starts and after a brief loss', async () => {
    await start()
    at('open', [300, 420])
    expect(at('point', [300, 420], [320, 300])).toEqual({ x: 320, y: 300 })
    now += 33
    send([])
    // Back nearby: the aim does not ease from where it was before the loss.
    expect(at('point', [330, 420], [350, 300])).toEqual({ x: 350, y: 300 })
  })

  it('pops a bubble under a jittering fingertip, not under a slow pass', async () => {
    await start()
    // Cross bubble 1 slowly from left to right: 400 px per second, about 400 ms on it.
    for (let x = 160; x <= 440; x += 13) at('point', [x, 420], [x, 300])
    expect(selected).toEqual([])
    at('open', [600, 420])
    // Come back and point at it with a small tremor.
    for (let i = 0; i < 8; i++) at('point', [300, 420], [300 + (i % 2 ? 5 : -5), 300 + (i % 3 ? 4 : -4)])
    expect(selected).toEqual(['bubble-1'])
  })
})

const drum: Controls['hitTest'] = (x, y) => Math.hypot(x - 600, y - 360) < 80 ? 'drum' : null
const pauses = () => actions.filter(a => a.kind === 'pause')

/** Center with an open palm while the fingertip already rests on the center drum. */
async function centerOnDrum() {
  await start(drum, false)
  while (trackingAt === null) at('open', [600, 400], [600, 360])
  return trackingAt
}

describe('connectHand center tap guard', () => {
  it('does not pop the center drum under a finger that was already there as play begins', async () => {
    const begun = await centerOnDrum()
    while (now < begun + 240) at('point', [600, 400], [600, 360])
    expect(selected).toEqual([])
    while (now < begun + 600) at('point', [600, 400], [600, 360])
    expect(selected).toEqual(['drum'])
  })

  it('drums with no delay after the fingertip leaves the center, even when back at once', async () => {
    const begun = await centerOnDrum()
    at('point', [800, 400], [800, 360])
    let popped: number | null = null
    while (popped === null && now < begun + 600) {
      at('point', [600, 400], [600, 360])
      if (selected.length) popped = now
    }
    // Back on the drum after one frame away: the normal 120 ms run, well inside the guard time.
    expect(popped).not.toBe(null)
    expect(popped!).toBeLessThan(begun + 250)
  })

  it('keeps aiming and popping away from the center unchanged', async () => {
    await start(undefined, false)
    while (trackingAt === null) at('open', [600, 360], [600, 300])
    // Straight to the bubble right after centering: it pops on the fifth frame as always.
    for (let i = 0; i < 4; i++) at('point', [300, 420], [300, 300])
    expect(selected).toEqual([])
    at('point', [300, 420], [300, 300])
    expect(selected).toEqual(['bubble-1'])
  })
})

describe('connectHand pause reasons', () => {
  it('marks only a loss past the grace time as lost', async () => {
    await start()
    for (let i = 0; i < 14; i++) {
      now += 33
      send([])
    }
    expect(pauses()).toEqual([{ kind: 'pause', reason: 'lost' }])
  })

  it('keeps a plain pause for two hands', async () => {
    await start()
    now += 33
    send([{ ...camera(300, 420), pose: 'open' }, { ...camera(900, 420), pose: 'open' }])
    expect(pauses()).toEqual([{ kind: 'pause' }])
  })

  it('keeps a plain pause for a resize', async () => {
    await start()
    resize()
    expect(pauses()).toEqual([{ kind: 'pause' }])
  })

  it('keeps a plain pause for a hand back far away after a brief loss', async () => {
    await start()
    at('open', [300, 420])
    now += 33
    send([])
    at('open', [1100, 100])
    expect(pauses()).toEqual([{ kind: 'pause' }])
  })
})

describe('connectHand silk', () => {
  let hovers: (string | null)[]
  const web = (x: number, y: number) => Math.hypot(x - 300, y - 300) < 80 ? 'web' : null
  const silkControls = (): Partial<Controls> => ({
    isSilkTarget: target => target === 'web',
    // A silk target that is also tappable must still never tap.
    isTappable: target => target === 'web',
    hover: target => { hovers.push(target) },
  })
  const hover = () => hovers.at(-1)
  const hold = (pose: Palm['pose'], count: number, palm: [number, number] = [300, 300], tip?: [number, number]) => {
    for (let i = 0; i < count; i++) at(pose, palm, tip)
  }
  /** Rest an open palm long enough to arm. */
  const arm = () => hold('open', 12)

  beforeEach(() => { hovers = [] })

  it('arms after a still open palm, then fires one select on a stable silk pose', async () => {
    await start(web, true, silkControls())
    hold('open', 4)
    expect(hover()).toBe(null)
    hold('open', 8)
    expect(hover()).toBe('web')
    expect(selected).toEqual([])
    hold('uncertain', 3)
    expect(hover()).toBe('web')
    expect(selected).toEqual([])
    hold('silk', 6)
    expect(selected).toEqual(['web'])
    expect(hover()).toBe(null)
    // The same pose never repeats, and a held open palm without a silk pose never fires.
    hold('silk', 30)
    expect(selected).toEqual(['web'])
    // Reopen and rearm shoots again.
    hold('open', 4)
    hold('silk', 6)
    expect(selected).toEqual(['web'])
    arm()
    hold('silk', 6)
    expect(selected).toEqual(['web', 'web'])
  })

  it('never selects a silk target by dwell or tap', async () => {
    await start(web, true, silkControls())
    for (const pose of ['open', 'point', 'closed'] as const) hold(pose, 40, [300, 420], [300, 300])
    hold('open', 40)
    hold('point', 40, [300, 420], [300, 300])
    expect(selected).toEqual([])
  })

  it('fires nothing without the arming rest', async () => {
    await start(web, true, silkControls())
    hold('silk', 30)
    hold('open', 4)
    hold('silk', 10)
    expect(selected).toEqual([])
  })

  it('cancels the lock when the aim leaves the target', async () => {
    await start(web, true, silkControls())
    arm()
    expect(hover()).toBe('web')
    hold('open', 1, [800, 300])
    expect(hover()).toBe(null)
    hold('silk', 8)
    expect(selected).toEqual([])
  })

  it('cancels on even a one frame loss, a resize and a pause', async () => {
    await start(web, true, silkControls())
    arm()
    now += 33
    send([])
    expect(hover()).toBe(null)
    hold('silk', 8)
    expect(selected).toEqual([])

    arm()
    expect(hover()).toBe('web')
    resize()
    expect(hover()).toBe(null)
    expect(actions.filter(a => a.kind === 'pause').length).toBe(1)
    expect(selected).toEqual([])
  })

  it('cancels on a frame gap', async () => {
    await start(web, true, silkControls())
    arm()
    now += 900
    hold('silk', 8)
    expect(selected).toEqual([])
  })

  it('cancels when the controls are replaced', async () => {
    await start(web, true, silkControls())
    arm()
    expect(hover()).toBe('web')
    const other: Controls = {
      hitTest: web, dispatch: a => { if (a.kind === 'select') selected.push(`other:${a.target}`) },
      isHolding: () => false, preview() {}, next() {}, isSilkTarget: t => t === 'web',
    }
    swapped = other
    hold('silk', 8)
    expect(hover()).toBe(null)
    expect(selected).toEqual([])
    // The new controls arm from nothing.
    arm()
    hold('silk', 6)
    expect(selected).toEqual(['other:web'])
  })

  it('leaves controls without isSilkTarget unchanged', async () => {
    await start()
    hold('open', 12, [300, 300])
    hold('silk', 8, [300, 300])
    expect(selected).toEqual([])
  })
})

it('does not undo twice after a long move within the same detective button', async () => {
  await start(x => x < 500 ? 'undo' : null, true, { requireDwellExit: true })
  const hold = (x: number) => {
    for (let i = 0; i < 40; i++) {
      now += 33
      send([{ ...camera(x, 360), pose: 'open' }])
    }
  }
  hold(200)
  hold(350)
  expect(selected).toEqual(['undo'])
  hold(600)
  hold(350)
  expect(selected).toEqual(['undo', 'undo'])
})

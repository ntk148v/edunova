import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { Controls } from '../src/runtime/contract'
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

beforeEach(() => {
  now = 0
  draws = []
  selected = []
  const board = new Board()
  vi.stubGlobal('HTMLCanvasElement', Board)
  vi.stubGlobal('innerWidth', 1200)
  vi.stubGlobal('innerHeight', 720)
  vi.stubGlobal('window', { addEventListener() {}, removeEventListener() {}, setTimeout: () => 0 })
  vi.stubGlobal('document', { elementFromPoint: () => board })
  vi.spyOn(performance, 'now').mockImplementation(() => now)
})

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

async function start() {
  const { connectHand } = await import('../src/input/hand')
  const controls: Controls = {
    // One bubble around (300, 300); the palm below it at (300, 420) is over nothing.
    hitTest: (x, y) => Math.hypot(x - 300, y - 300) < 80 ? 'bubble-1' : null,
    isTappable: target => target.startsWith('bubble-'),
    dispatch: action => { if (action.kind === 'select') selected.push(action.target) },
    isHolding: () => false,
    preview() {},
    next() {},
  }
  const fake: Camera = { start: async frame => { send = frame }, stop() {} }
  connectHand(fake, {
    controls: () => controls,
    drawProgress: (point, _progress, look) => draws.push({
      point: point && { x: Math.round(point.x), y: Math.round(point.y) }, look,
    }),
    state() {},
    ready() {},
    starting() {},
    error() {},
  })
  await Promise.resolve()
  // Hold an open palm in the center to start play.
  for (; now <= 800; now += 33) send([{ ...camera(600, 360), pose: 'open' }])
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

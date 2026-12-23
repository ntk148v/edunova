import { describe, expect, it } from 'vitest'
import { createTap, LEAVE } from '../src/input/tap'

const at = (x: number, y = 300) => [x, y] as const

/** Feed `pointing` frames on one target every 33 ms from `from` until `to`. Returns the pops. */
function hold(tap: ReturnType<typeof createTap>, target: string | null, x: number, from: number, to: number, pointing = true) {
  const pops: (string | null)[] = []
  for (let ms = from; ms <= to; ms += 33) pops.push(tap.sample(pointing, target, at(x), ms))
  return pops.filter(Boolean)
}

describe('createTap', () => {
  it('pops after 120 ms and two frames of steady pointing on the same target, without a hold', () => {
    const tap = createTap()
    expect(tap.sample(true, 'bubble-1', at(200), 0)).toBe(null)
    expect(tap.sample(true, 'bubble-1', at(200), 66)).toBe(null)
    expect(tap.sample(true, 'bubble-1', at(200), 119)).toBe(null)
    expect(tap.sample(true, 'bubble-1', at(200), 120)).toBe('bubble-1')
  })

  it('needs two frames even after a long frame gap', () => {
    const tap = createTap()
    expect(tap.sample(true, 'bubble-1', at(200), 0)).toBe(null)
    expect(tap.sample(true, 'bubble-1', at(200), 300)).toBe('bubble-1')
    const other = createTap()
    other.sample(false, null, at(200), 0)
    expect(other.sample(true, 'bubble-1', at(200), 300)).toBe(null)
  })

  it('never pops without a steady point', () => {
    const tap = createTap()
    expect(hold(tap, 'bubble-1', 200, 0, 2000, false)).toEqual([])
    // Pointing frames broken by other shapes never add up.
    for (let ms = 2000; ms < 3000; ms += 100) {
      expect(tap.sample(true, 'bubble-1', at(200), ms)).toBe(null)
      expect(tap.sample(true, 'bubble-1', at(200), ms + 33)).toBe(null)
      expect(tap.sample(false, null, at(200), ms + 66)).toBe(null)
    }
  })

  it('does not count a brief uncertain frame towards a pop', () => {
    const tap = createTap()
    tap.sample(true, 'bubble-1', at(200), 0)
    tap.sample(true, 'bubble-1', at(200), 80)
    // Uncertain at 110 ms: the run starts again at the next pointing frame.
    expect(tap.sample(false, null, at(200), 110)).toBe(null)
    expect(tap.sample(true, 'bubble-1', at(200), 140)).toBe(null)
    expect(tap.sample(true, 'bubble-1', at(200), 250)).toBe(null)
    expect(tap.sample(true, 'bubble-1', at(200), 260)).toBe('bubble-1')
  })

  it('leaves a bubble whole when a pointing finger only passes over it', () => {
    const tap = createTap()
    expect(hold(tap, 'bubble-1', 200, 0, 200)).toEqual(['bubble-1'])
    // Sweep to bubble 3 across bubble 2 in under 120 ms, between empty gaps.
    expect(hold(tap, null, 300, 233, 266)).toEqual([])
    expect(hold(tap, 'bubble-2', 450, 299, 365)).toEqual([])
    expect(hold(tap, null, 600, 398, 431)).toEqual([])
    expect(hold(tap, 'bubble-3', 750, 464, 700)).toEqual(['bubble-3'])
  })

  it('restarts the run when the target changes without a gap', () => {
    const tap = createTap()
    tap.sample(true, 'bubble-2', at(450), 0)
    tap.sample(true, 'bubble-2', at(450), 100)
    expect(tap.sample(true, 'bubble-3', at(750), 130)).toBe(null)
    expect(tap.sample(true, 'bubble-3', at(750), 200)).toBe(null)
    expect(tap.sample(true, 'bubble-3', at(750), 250)).toBe('bubble-3')
  })

  it('does not pop again under a still finger, even when the bubble grows back', () => {
    const tap = createTap()
    expect(hold(tap, 'bubble-1', 200, 0, 200)).toEqual(['bubble-1'])
    // Popped: nothing under the finger, then the same bubble respawns a little aside.
    expect(hold(tap, null, 205, 233, 1200)).toEqual([])
    for (let ms = 1233; ms < 3000; ms += 33) expect(tap.sample(true, 'bubble-1', at(210, 310), ms)).toBe(null)
  })

  it('does not pop the respawned bubble when the pose flickers while the fingertip stays', () => {
    const tap = createTap()
    expect(hold(tap, 'bubble-1', 200, 0, 200)).toEqual(['bubble-1'])
    for (let ms = 300; ms < 3000; ms += 300) {
      // Uncertain frame: no target is passed, the actual fingertip barely moves.
      expect(tap.sample(false, null, at(203), ms)).toBe(null)
      expect(hold(tap, 'bubble-1', 200, ms + 33, ms + 260)).toEqual([])
    }
  })

  it('pops a different bubble while still pointing', () => {
    const tap = createTap()
    expect(hold(tap, 'bubble-1', 200, 0, 200)).toEqual(['bubble-1'])
    expect(hold(tap, 'bubble-2', 300, 233, 400)).toEqual(['bubble-2'])
  })

  it('pops the same bubble again after the fingertip travels away and back, also off the board', () => {
    const tap = createTap()
    expect(hold(tap, 'bubble-1', 200, 0, 200)).toEqual(['bubble-1'])
    // Travel away with an open hand, past the left edge: no target, only the fingertip.
    expect(tap.sample(false, null, at(200 - LEAVE - 10), 300)).toBe(null)
    expect(hold(tap, 'bubble-1', 200, 1500, 1700)).toEqual(['bubble-1'])
  })

  it('after a brief loss needs a steady point again and keeps the last pop latched', () => {
    const tap = createTap()
    expect(hold(tap, 'bubble-1', 200, 0, 200)).toEqual(['bubble-1'])
    tap.interrupt()
    expect(hold(tap, 'bubble-1', 200, 400, 800)).toEqual([])
    tap.sample(true, 'bubble-2', at(500), 900)
    tap.interrupt()
    expect(tap.sample(true, 'bubble-2', at(500), 1000)).toBe(null)
    expect(tap.sample(true, 'bubble-2', at(500), 1100)).toBe(null)
    expect(tap.sample(true, 'bubble-2', at(500), 1120)).toBe('bubble-2')
  })

  it('leaves a bubble whole when a pointing finger crosses it slowly', () => {
    const tap = createTap()
    // 400 scene units per second across a 160-unit bubble: more than 120 ms on it, never still.
    for (let ms = 0, x = 120; x <= 280; ms += 33, x += 13) {
      expect(tap.sample(true, 'bubble-3', at(x), ms)).toBe(null)
    }
  })

  it('pops when a deliberate slow finger settles on the bubble, with jitter', () => {
    const tap = createTap()
    let ms = 0
    for (let x = 120; x < 200; x += 10, ms += 33) expect(tap.sample(true, 'bubble-3', at(x), ms)).toBe(null)
    const pops: (string | null)[] = []
    for (let i = 0; i < 6; i++, ms += 33) pops.push(tap.sample(true, 'bubble-3', at(200 + (i % 2 ? 6 : -6), 300 + (i % 3) * 4), ms))
    expect(pops.filter(Boolean)).toEqual(['bubble-3'])
  })

  it('needs a target and a fingertip position to pop', () => {
    const tap = createTap()
    expect(hold(tap, null, 200, 0, 300)).toEqual([])
    for (let ms = 300; ms < 600; ms += 33) expect(tap.sample(true, 'bubble-1', null, ms)).toBe(null)
  })
})

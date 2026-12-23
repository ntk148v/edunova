import { describe, expect, it } from 'vitest'
import { createTap, LEAVE } from '../src/input/tap'

const at = (x: number, y = 300) => [x, y] as const

describe('createTap', () => {
  it('pops as soon as a pointing finger is steady over a target, without a hold', () => {
    const tap = createTap()
    expect(tap.sample(true, 'bubble-1', at(200), 0)).toBe(null)
    expect(tap.sample(true, 'bubble-1', at(200), 33)).toBe(null)
    expect(tap.sample(true, 'bubble-1', at(200), 66)).toBe('bubble-1')
  })

  it('never pops without a steady point', () => {
    const tap = createTap()
    for (let ms = 0; ms < 2000; ms += 33) expect(tap.sample(false, 'bubble-1', at(200), ms)).toBe(null)
    // One noisy pointing frame between other shapes is not enough.
    for (let ms = 2000; ms < 3000; ms += 66) {
      expect(tap.sample(true, 'bubble-1', at(200), ms)).toBe(null)
      expect(tap.sample(false, 'bubble-1', at(200), ms + 33)).toBe(null)
    }
  })

  it('does not pop again under a still finger, even when the bubble grows back', () => {
    const tap = createTap()
    tap.sample(true, 'bubble-1', at(200), 0)
    expect(tap.sample(true, 'bubble-1', at(200), 60)).toBe('bubble-1')
    // Popped: nothing under the finger, then the same bubble respawns a little aside.
    for (let ms = 90; ms < 1200; ms += 33) expect(tap.sample(true, null, at(205), ms)).toBe(null)
    for (let ms = 1200; ms < 3000; ms += 33) expect(tap.sample(true, 'bubble-1', at(210, 310), ms)).toBe(null)
  })

  it('does not pop the respawned bubble when the pose flickers while the fingertip stays', () => {
    const tap = createTap()
    tap.sample(true, 'bubble-1', at(200), 0)
    expect(tap.sample(true, 'bubble-1', at(200), 60)).toBe('bubble-1')
    for (let ms = 100; ms < 2000; ms += 100) {
      // Uncertain frame: no target is passed, the actual fingertip barely moves.
      expect(tap.sample(false, null, at(203), ms)).toBe(null)
      expect(tap.sample(true, 'bubble-1', at(200), ms + 33)).toBe(null)
      expect(tap.sample(true, 'bubble-1', at(200), ms + 66)).toBe(null)
    }
  })

  it('pops a different bubble while still pointing', () => {
    const tap = createTap()
    tap.sample(true, 'bubble-1', at(200), 0)
    expect(tap.sample(true, 'bubble-1', at(200), 60)).toBe('bubble-1')
    expect(tap.sample(true, null, at(260), 90)).toBe(null)
    expect(tap.sample(true, 'bubble-2', at(300), 120)).toBe('bubble-2')
  })

  it('pops the same bubble again after the fingertip travels away and back', () => {
    const tap = createTap()
    tap.sample(true, 'bubble-1', at(200), 0)
    expect(tap.sample(true, 'bubble-1', at(200), 60)).toBe('bubble-1')
    // Travel away with an open hand: no target is passed, only the fingertip.
    expect(tap.sample(false, null, at(200 + LEAVE + 10), 300)).toBe(null)
    tap.sample(true, 'bubble-1', at(200), 1500)
    expect(tap.sample(true, 'bubble-1', at(200), 1550)).toBe('bubble-1')
  })

  it('after a brief loss needs a steady point again and keeps the last pop latched', () => {
    const tap = createTap()
    tap.sample(true, 'bubble-1', at(200), 0)
    expect(tap.sample(true, 'bubble-1', at(200), 60)).toBe('bubble-1')
    tap.interrupt()
    expect(tap.sample(true, 'bubble-1', at(200), 400)).toBe(null)
    expect(tap.sample(true, 'bubble-1', at(200), 450)).toBe(null)
    tap.interrupt()
    expect(tap.sample(true, 'bubble-2', at(500), 600)).toBe(null)
    expect(tap.sample(true, 'bubble-2', at(500), 650)).toBe('bubble-2')
  })

  it('needs no target and a fingertip position to pop', () => {
    const tap = createTap()
    tap.sample(true, null, null, 0)
    expect(tap.sample(true, null, null, 100)).toBe(null)
    expect(tap.sample(true, 'bubble-1', null, 200)).toBe(null)
    expect(tap.sample(true, 'bubble-1', at(200), 300)).toBe('bubble-1')
  })
})

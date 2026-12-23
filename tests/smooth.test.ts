import { describe, expect, it } from 'vitest'
import { createSmooth, FAST, SMOOTH_GAP_MS } from '../src/input/smooth'

const SIZE = 720
/** Repeatable noise in [-1, 1]. */
const noise = (i: number) => Math.sin(i * 12.9898) * 43758.5453 % 1

describe('createSmooth', () => {
  it('suppresses fine jitter of a still hand', () => {
    const smooth = createSmooth()
    let raw = 0
    let out = 0
    for (let i = 0; i < 90; i++) {
      const p = { x: 600 + noise(i) * 6, y: 360 + noise(i + 500) * 6 }
      const q = smooth.sample(p, i * 33, SIZE)
      if (i < 10) continue
      raw += Math.hypot(p.x - 600, p.y - 360)
      out += Math.hypot(q.x - 600, q.y - 360)
    }
    expect(out).toBeLessThan(raw * 0.6)
  })

  it('follows a fast reach with no lag', () => {
    const smooth = createSmooth()
    const step = FAST * SIZE * 0.033 * 1.2
    for (let i = 0; i < 20; i++) {
      const p = { x: 100 + i * step, y: 200 + i * step / 2 }
      expect(smooth.sample(p, i * 33, SIZE)).toEqual(p)
    }
  })

  it('keeps the lag of a moderate move under one frame of travel', () => {
    const smooth = createSmooth()
    for (let i = 0; i < 30; i++) {
      const p = { x: 100 + i * 10, y: 300 }
      const lag = p.x - smooth.sample(p, i * 33, SIZE).x
      expect(lag).toBeLessThan(10)
    }
  })

  it('never eases across a reset or a long frame gap', () => {
    const smooth = createSmooth()
    smooth.sample({ x: 100, y: 100 }, 0, SIZE)
    smooth.sample({ x: 100, y: 100 }, 33, SIZE)
    smooth.reset()
    expect(smooth.sample({ x: 110, y: 104 }, 66, SIZE)).toEqual({ x: 110, y: 104 })
    expect(smooth.sample({ x: 120, y: 108 }, 66 + SMOOTH_GAP_MS + 1, SIZE)).toEqual({ x: 120, y: 108 })
  })

  it('stays inside the screen along a clamped edge', () => {
    const smooth = createSmooth()
    for (let i = 0; i < 60; i++) {
      const q = smooth.sample({ x: 0, y: 360 + noise(i) * 8 }, i * 33, SIZE)
      expect(q.x).toBe(0)
      expect(Math.abs(q.y - 360)).toBeLessThanOrEqual(8)
    }
  })
})

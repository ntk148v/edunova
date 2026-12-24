import { describe, expect, it } from 'vitest'
import { habitats } from '../src/content/habitats'
import { scatter } from '../src/games/tiny/bits'

const fixed = () => 0.5

describe('habitat bits', () => {
  it('gives each habitat its own small effect', () => {
    expect(Object.fromEntries(habitats.map(h => [h.id, h.bits]))).toEqual({ farm: 'straw', sea: 'bubbles', home: 'fluff', forest: 'leaves' })
  })
  it('lets straw fall as thin stalks', () => {
    const pieces = scatter('straw', fixed)
    expect(pieces).toHaveLength(8)
    for (const p of pieces) {
      expect(p.round).toBe(false)
      expect(p.dy).toBeGreaterThan(0)
      expect(p.h).toBeGreaterThan(p.w * 3)
    }
  })
  it('lets leaves fall as small broad pieces', () => {
    const pieces = scatter('leaves', fixed)
    expect(pieces).toHaveLength(8)
    for (const p of pieces) {
      expect(p.round).toBe(false)
      expect(p.dy).toBeGreaterThan(0)
      expect(p.w).toBeGreaterThan(p.h)
    }
  })
  it('lets bubbles rise as round drops', () => {
    for (const p of scatter('bubbles', fixed)) {
      expect(p.round).toBe(true)
      expect(p.dy).toBeLessThan(0)
    }
  })
  it('spreads pieces to both sides', () => {
    const dx = scatter('fluff', fixed).map(p => p.dx)
    expect(Math.min(...dx)).toBeLessThan(0)
    expect(Math.max(...dx)).toBeGreaterThan(0)
  })
})

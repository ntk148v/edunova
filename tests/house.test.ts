import { describe, expect, it } from 'vitest'
import { choose } from '../src/games/house/rules'
import type { Shape } from '../src/games/house/rules'

describe('house choose', () => {
  it('fits only the circle piece', () => {
    expect(choose('square')).toBe('retry')
    expect(choose('circle')).toBe('fit')
    expect(choose('triangle')).toBe('retry')
  })

  it('answers for every shape and fits exactly one of them', () => {
    const shapes: Shape[] = ['circle', 'square', 'triangle']
    for (const shape of shapes) {
      expect(['fit', 'retry']).toContain(choose(shape))
    }
    expect(shapes.filter((s) => choose(s) === 'fit')).toEqual(['circle'])
  })

  it('is pure: the same shape always yields the same result', () => {
    for (let i = 0; i < 3; i += 1) {
      expect(choose('circle')).toBe('fit')
      expect(choose('square')).toBe('retry')
      expect(choose('triangle')).toBe('retry')
    }
  })
})

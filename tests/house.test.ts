import { describe, expect, it } from 'vitest'
import { choose, LEVELS, place, plan, SPOTS, spots } from '../src/games/house/rules'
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

describe('house levels', () => {
  const levels = [2, 3, 4, 5, 6]

  it('level 2 asks for a square and level 3 for a triangle on the roof', () => {
    for (const replay of [0, 1]) {
      expect(plan(2, replay).steps).toEqual([{ shape: 'square', socket: 'door' }])
      expect(plan(3, replay).steps).toEqual([{ shape: 'triangle', socket: 'roof' }])
    }
  })

  it('levels 4 to 6 build 2, 3 then 4 shapes, the last one repeating a shape', () => {
    for (const replay of [0, 1]) {
      expect(levels.map((l) => plan(l, replay).steps.length)).toEqual([1, 1, 2, 3, 4])
      const last = plan(6, replay).steps.map((s) => s.shape)
      expect(new Set(last).size).toBeLessThan(last.length)
    }
  })

  it('adds more pieces as levels rise, all goal shapes are there and one hole each', () => {
    const counts = levels.map((l) => plan(l, 0).pieces.length)
    expect(counts).toEqual([...counts].sort((a, b) => a - b))
    expect(counts.at(-1)).toBeGreaterThan(plan(4, 0).steps.length)
    for (const l of levels) {
      for (const replay of [0, 1]) {
        const { steps, pieces } = plan(l, replay)
        for (const { shape } of steps) expect(pieces).toContain(shape)
        expect(new Set(steps.map((s) => s.socket)).size).toBe(steps.length)
        expect(pieces.length).toBeGreaterThan(steps.length)
        expect(pieces.length).toBeLessThanOrEqual(SPOTS)
      }
    }
  })

  it('later replays change the layout and sequence levels alternate the goal', () => {
    for (const l of levels) {
      expect(spots(plan(l, 1).pieces.length, l, 1)).not.toEqual(spots(plan(l, 0).pieces.length, l, 0))
    }
    for (const l of [4, 5, 6]) expect(plan(l, 1).steps).not.toEqual(plan(l, 0).steps)
    expect(plan(5, 2)).toEqual(plan(5, 0))
  })

  it('gives every piece its own mat spot', () => {
    for (const l of levels) {
      for (const replay of [0, 1, 2, 3]) {
        const at = spots(plan(l, replay).pieces.length, l, replay)
        expect(new Set(at).size).toBe(at.length)
        for (const i of at) expect(i).toBeGreaterThanOrEqual(0)
      }
    }
  })

  it('accepts only the next shape in order, and nothing after the end', () => {
    const { steps } = plan(6, 0)
    expect(steps.map((s) => s.shape)).toEqual(['circle', 'triangle', 'circle', 'square'])
    expect(place(steps, 0, 'triangle')).toBe('retry')
    expect(place(steps, 0, 'circle')).toBe('fit')
    expect(place(steps, 1, 'circle')).toBe('retry')
    expect(place(steps, 1, 'triangle')).toBe('fit')
    expect(place(steps, 3, 'diamond')).toBe('retry')
    expect(place(steps, 3, 'square')).toBe('fit')
    expect(place(steps, 4, 'square')).toBe('retry')
  })

  it('the diamond never fits, not even where a square goes', () => {
    for (const l of levels) {
      const { steps } = plan(l, 0)
      steps.forEach((_, i) => expect(place(steps, i, 'diamond')).toBe('retry'))
    }
    expect(choose('diamond')).toBe('retry')
  })

  it('has six levels', () => expect(LEVELS).toBe(6))
})

import { describe, expect, it } from 'vitest'
import { MAX_LENGTH, MIN_LENGTH, makePattern, nextLength, press, type Drum } from '../src/games/music/rules'

// A repeatable random source: cycles through the given values.
const sequence = (...values: number[]) => {
  let i = 0
  return () => values[i++ % values.length]!
}

describe('music makePattern', () => {
  it('makes the asked length, clamped to 2–4', () => {
    expect(makePattern(2)).toHaveLength(2)
    expect(makePattern(3)).toHaveLength(3)
    expect(makePattern(4)).toHaveLength(4)
    expect(makePattern(1)).toHaveLength(MIN_LENGTH)
    expect(makePattern(0)).toHaveLength(MIN_LENGTH)
    expect(makePattern(9)).toHaveLength(MAX_LENGTH)
    expect(makePattern(Number.NaN)).toHaveLength(MIN_LENGTH)
  })

  it('never repeats a drum on adjacent steps, even when the random source insists', () => {
    expect(makePattern(4, () => 0)).toEqual([0, 1, 0, 1])
    expect(makePattern(4, () => 0.999)).toEqual([2, 1, 2, 1])
    for (let k = 0; k < 300; k++) {
      const pattern = makePattern(4)
      for (let i = 1; i < pattern.length; i++) expect(pattern[i]).not.toBe(pattern[i - 1])
      for (const drum of pattern) expect([0, 1, 2]).toContain(drum)
    }
  })

  it('stays in range for edge random values', () => {
    expect(makePattern(3, sequence(1, -0.5, 1))).toEqual([2, 0, 2])
  })

  it('uses every drum across many patterns', () => {
    const seen = new Set<Drum>()
    for (let k = 0; k < 50; k++) makePattern(2).forEach(d => seen.add(d))
    expect([...seen].sort()).toEqual([0, 1, 2])
  })
})

describe('music press', () => {
  const pattern: Drum[] = [2, 0, 1]

  it('accepts the expected drum and completes on the last step', () => {
    expect(press(pattern, 0, 2)).toBe('next')
    expect(press(pattern, 1, 0)).toBe('next')
    expect(press(pattern, 2, 1)).toBe('complete')
  })

  it('rejects a different drum and steps outside the pattern', () => {
    expect(press(pattern, 0, 0)).toBe('wrong')
    expect(press(pattern, 2, 2)).toBe('wrong')
    expect(press(pattern, 3, 1)).toBe('wrong')
    expect(press(pattern, -1, 2)).toBe('wrong')
    expect(press([], 0, 0)).toBe('wrong')
  })
})

describe('music nextLength', () => {
  const independent = { done: true, hinted: false, interrupted: false }
  const helped = { done: true, hinted: true, interrupted: false }

  it('grows one step after an independent full success, up to the cap', () => {
    expect(nextLength(2, independent)).toBe(3)
    expect(nextLength(3, independent)).toBe(4)
    expect(nextLength(4, independent)).toBe(4)
  })

  it('eases back one step after a helped success, down to the start', () => {
    expect(nextLength(4, helped)).toBe(3)
    expect(nextLength(3, helped)).toBe(2)
    expect(nextLength(2, helped)).toBe(2)
  })

  it('keeps the level after an interrupted or unfinished round', () => {
    expect(nextLength(3, { ...independent, interrupted: true })).toBe(3)
    expect(nextLength(3, { ...helped, interrupted: true })).toBe(3)
    expect(nextLength(3, { done: false, hinted: false, interrupted: false })).toBe(3)
  })

  it('clamps an out-of-range level', () => {
    expect(nextLength(9, independent)).toBe(MAX_LENGTH)
    expect(nextLength(0, helped)).toBe(MIN_LENGTH)
  })
})

import { describe, expect, it } from 'vitest'
import { clampLevel, expected, LEVELS, levelOf, MAX_LENGTH, MIN_LENGTH, makePattern, press, type Drum } from '../src/games/music/rules'

// A repeatable random source: cycles through the given values.
const sequence = (...values: number[]) => {
  let i = 0
  return () => values[i++ % values.length]!
}

describe('music makePattern', () => {
  it('makes the asked length, clamped to 2–6', () => {
    for (const n of [2, 3, 4, 5, 6]) expect(makePattern(n)).toHaveLength(n)
    expect(makePattern(1)).toHaveLength(MIN_LENGTH)
    expect(makePattern(0)).toHaveLength(MIN_LENGTH)
    expect(makePattern(9)).toHaveLength(MAX_LENGTH)
    expect(makePattern(Number.NaN)).toHaveLength(MIN_LENGTH)
  })

  it('never repeats a drum on adjacent steps, even when the random source insists', () => {
    expect(makePattern(3, () => 0)).toEqual([0, 1, 0])
    expect(makePattern(6, () => 0.999, { reverse: true })).toEqual([2, 1, 2, 1, 2, 0])
    for (let k = 0; k < 300; k++) {
      for (const pattern of [makePattern(4), makePattern(6, Math.random, { reverse: true })]) {
        for (let i = 1; i < pattern.length; i++) expect(pattern[i]).not.toBe(pattern[i - 1])
        for (const drum of pattern) expect([0, 1, 2]).toContain(drum)
      }
    }
  })

  it('uses all three drums from four beats, so a long pattern is never a plain back-and-forth', () => {
    expect(makePattern(4, () => 0)).toEqual([0, 1, 0, 2])
    for (let k = 0; k < 300; k++) {
      for (const n of [4, 5, 6]) expect(new Set(makePattern(n))).toHaveProperty('size', 3)
    }
  })

  it('makes the first and last beats differ for a backwards level, so the first tap really changes', () => {
    expect(makePattern(4, () => 0, { reverse: true })).toEqual([0, 1, 0, 2])
    expect(makePattern(5, () => 0, { reverse: true })).toEqual([0, 1, 0, 1, 2])
    for (let k = 0; k < 300; k++) {
      for (const n of [4, 5, 6]) {
        const pattern = makePattern(n, Math.random, { reverse: true })
        expect(pattern[0]).not.toBe(pattern.at(-1))
        expect(expected(pattern, true)).not.toEqual(pattern)
      }
    }
  })

  it('avoids repeating the previous pattern when it can', () => {
    const previous: Drum[] = [0, 1]
    expect(makePattern(2, sequence(0, 0, 0.5, 0.5), { avoid: previous })).toEqual([1, 2])
    for (let k = 0; k < 100; k++) {
      const last = makePattern(4)
      expect(makePattern(4, Math.random, { avoid: last })).not.toEqual(last)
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

describe('music levels', () => {
  it('grows 2, 3, 4 beats forwards, then 4, 5, 6 beats backwards', () => {
    expect([1, 2, 3, 4, 5, 6].map(levelOf)).toEqual([
      { length: 2, reverse: false }, { length: 3, reverse: false }, { length: 4, reverse: false },
      { length: 4, reverse: true }, { length: 5, reverse: true }, { length: 6, reverse: true },
    ])
    expect(LEVELS).toBe(6)
  })

  it('clamps an out-of-range level', () => {
    expect(clampLevel(0)).toBe(1)
    expect(clampLevel(9)).toBe(LEVELS)
    expect(clampLevel(Number.NaN)).toBe(1)
    expect(clampLevel(2.4)).toBe(2)
    expect(levelOf(-3)).toEqual(levelOf(1))
  })

  it('plays a backwards level from the last beat to the first', () => {
    const pattern: Drum[] = [0, 2, 1, 2]
    const order = expected(pattern, true)
    expect(order).toEqual([2, 1, 2, 0])
    expect(pattern).toEqual([0, 2, 1, 2])
    expect(expected(pattern, false)).toEqual(pattern)
    // The forward first drum is wrong when playing backwards.
    expect(press(order, 0, 0)).toBe('wrong')
    expect(press(order, 0, 2)).toBe('next')
    expect(press(order, 3, 0)).toBe('complete')
  })
})

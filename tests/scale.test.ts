import { describe, expect, it } from 'vitest'
import { check, clampLevel, pairKey, puzzle, tilt, type Puzzle } from '../src/games/scale/rules'

const subsets = (p: Puzzle) => Array.from({ length: 1 << p.row.length }, (_, m) =>
  new Set(p.row.flatMap((_, i) => m & (1 << i) ? [i] : [])))
const solutions = (p: Puzzle) => subsets(p).filter(on => ['solved', 'first'].includes(check(p, on, [])))

describe('scale rules', () => {
  it('every level has a reachable solution within 20', () => {
    for (let level = 1; level <= 6; level++) for (const round of [0, 1]) {
      const p = puzzle(level, round)
      const found = solutions(p)
      expect(found.length).toBeGreaterThanOrEqual(p.pairs)
      for (const on of found) {
        const sum = p.fixed.left.concat([...on].filter(i => p.row[i]!.pan === 'left').map(i => p.row[i]!.value))
        expect(sum.reduce((a, b) => a + b, 0)).toBeLessThanOrEqual(20)
      }
    }
  })

  it('needs two different pairs at level 6, order not counted', () => {
    const p = puzzle(6, 0)
    const [a, b] = solutions(p)
    expect(check(p, a!, [])).toBe('first')
    const found = [pairKey(p, a!)]
    expect(check(p, new Set([...a!].reverse()), found)).toBe('repeat')
    expect(check(p, b!, found)).toBe('solved')
  })

  it('reports the heavy side and a wrong basket count', () => {
    const p = puzzle(1, 0)
    expect(check(p, new Set(), [])).toBe('count')
    expect(check(p, new Set([0]), [])).toBe('light')
    expect(check(p, new Set([2]), [])).toBe('heavy')
    expect(tilt(7, 5)).toBe(-1)
    expect(clampLevel(9)).toBe(6)
  })
})

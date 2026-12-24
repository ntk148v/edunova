import { describe, expect, it } from 'vitest'
import { beamAngle, check, clampLevel, pairKey, pairsPuzzle, puzzle, tilt, type Puzzle } from '../src/games/scale/rules'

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

describe('Ghép ba cặp', () => {
  it.each([0, 1])('accepts all three equalities in any order on board %i', round => {
    const p = pairsPuzzle(round)
    const sets = solutions(p)
    expect(sets).toHaveLength(3)
    for (const [i, first] of sets.entries()) {
      const others = sets.filter((_, j) => j !== i)
      for (const [j, second] of others.entries()) {
        const third = others[1 - j]!
        const found = [pairKey(p, first), pairKey(p, second)]
        expect(check(p, first, [])).toBe('first')
        expect(check(p, second, found.slice(0, 1))).toBe('first')
        for (const pair of [first, second]) {
          expect(check(p, new Set([...pair].reverse()), found)).toBe('repeat')
        }
        expect(check(p, third, found)).toBe('solved')
      }
    }
    expect(sets.map(on => pairKey(p, on)).sort()).toEqual(round === 0
      ? ['8+1 = 5+4', '8+4 = 5+7', '8+6 = 5+9']
      : ['6+10 = 10+6', '6+5 = 10+1', '6+7 = 10+3'])
  })
})

it('tilts toward the heavier pan, with a steeper angle for a larger difference', () => {
  expect(beamAngle(7, 7)).toBe(0)
  expect(beamAngle(7, 8)).toBeGreaterThan(0)
  expect(beamAngle(7, 8)).toBeLessThan(beamAngle(7, 12))
  expect(beamAngle(8, 7)).toBe(-beamAngle(7, 8))
  expect(beamAngle(20, 0)).toBeCloseTo(-0.14)
})

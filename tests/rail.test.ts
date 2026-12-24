// tests/rail.test.ts
import { describe, expect, it } from 'vitest'
import { LEVELS, rotate, trace, type Puzzle } from '../src/games/rail/rules'

// Shortest solutions. Each number is one clockwise tap on that tile index.
// M1: 1
// M2: 1
// M3: 4, 1, 1
// M4: 3, 0, 1, 4
// M5: 1, 1, 5, 6, 2, 3
// M6: 4, 0, 1, 1, 5, 9, 10, 6
const CASES = [
  { taps: [1], path: [0, 1, 2], startStop: 1 },
  { taps: [1], path: [0, 1, 4, 5], startStop: 1 },
  { taps: [4, 1, 1], path: [3, 4, 1, 2], startStop: 4 },
  { taps: [3, 0, 1, 4], path: [3, 0, 1, 4, 5], startStop: 4 },
  { taps: [1, 1, 5, 6, 2, 3], path: [0, 1, 5, 6, 2, 3], startStop: 1 },
  { taps: [4, 0, 1, 1, 5, 9, 10, 6], path: [4, 0, 1, 5, 9, 10, 6, 7], startStop: 5 },
]

const solve = (p: Puzzle, taps: readonly number[]): Puzzle => taps.reduce(rotate, p)

describe('rail rules', () => {
  it('has six different levels with valid sizes', () => {
    expect(LEVELS).toHaveLength(6)
    expect(new Set(LEVELS.map((p) => JSON.stringify(p))).size).toBe(6)
    for (const p of LEVELS) expect(p.tiles).toHaveLength(p.cols * p.rows)
  })

  CASES.forEach(({ taps, path, startStop }, i) => {
    it(`solves M${i + 1}`, () => {
      const start = LEVELS[i]!
      const before = JSON.stringify(start)

      const first = trace(start)
      expect(first.end).toBe('gap')
      expect(first.stop).toBe(startStop)

      // No earlier tap wins.
      for (let n = 0; n < taps.length; n++) {
        expect(trace(solve(start, taps.slice(0, n))).end).not.toBe('win')
      }

      const result = trace(solve(start, taps))
      expect(result.end).toBe('win')
      expect(result.steps.map((s) => s.index)).toEqual(path)
      expect(result.stop).toBe(path[path.length - 1])
      expect(result.steps[0]?.enter).toBe(3)
      expect(result.steps[result.steps.length - 1]?.leave).toBe(1)
      expect(JSON.stringify(start)).toBe(before)
    })
  })

  it('keeps earlier states for undo', () => {
    const start = LEVELS[0]!
    const next = rotate(start, 1)
    expect(next).not.toBe(start)
    expect(start.tiles[1]?.ports).toEqual([0, 2])
    expect(next.tiles[1]?.ports).toEqual([1, 3])
    expect(solve(start, [1, 1, 1, 1])).toEqual(start)
  })

  it('ignores fixed, empty and unknown tiles', () => {
    const start = LEVELS[0]!
    expect(rotate(start, 0)).toBe(start)
    expect(rotate(start, 3)).toBe(start)
    expect(rotate(start, 99)).toBe(start)
  })

  it('requires the upper route in M4 to collect the star', () => {
    const lower = trace(solve(LEVELS[3]!, [4, 4]))
    expect(lower.steps.map(s => s.index)).toEqual([3, 6, 7, 4, 5])
    expect(lower).toMatchObject({ end: 'miss', stop: 0 })
  })

  it('stops on the last tile when the ball leaves the board', () => {
    const p: Puzzle = {
      cols: 1,
      rows: 2,
      entry: 0,
      exit: 1,
      stars: [],
      tiles: [{ ports: [3, 1] }, null],
    }
    const result = trace(p)
    expect(result).toMatchObject({ end: 'gap', stop: 0 })
    expect(result.steps).toHaveLength(1)
  })
})

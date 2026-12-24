// tests/garden.test.ts
import { describe, expect, it } from 'vitest'
import { cells, check, puzzle, water, type Puzzle } from '../src/games/garden/rules'

const LEVELS = [1, 2, 3, 4, 5, 6]

// Every press-count vector with 0..4 presses per hose. Order does not matter.
// More than 4 presses always overwaters, because need is at most 4.
function solutions(p: Puzzle): number[][] {
  let counts: number[][] = [[]]
  for (let hose = 0; hose < p.rows + p.cols; hose++) {
    counts = counts.flatMap((head) => [0, 1, 2, 3, 4].map((n) => [...head, n]))
  }
  return counts.filter((c) => {
    const history = c.flatMap((n, hose) => Array<number>(n).fill(hose))
    return check(p, history) === 'win'
  })
}

describe('garden rules', () => {
  it.each(LEVELS)('level %i has one solution in both rounds', (level) => {
    for (const round of [0, 1]) {
      const p = puzzle(level, round)
      expect(p.need).toHaveLength(p.rows * p.cols)
      expect(p.need).toContain(0)
      expect(p.need.every((n) => n >= 0 && n <= 4)).toBe(true)
      expect(solutions(p)).toHaveLength(1)
    }
  })

  it.each(LEVELS)('level %i mirrors both axes on odd rounds', (level) => {
    expect(puzzle(level, 1).need).toEqual([...puzzle(level, 0).need].reverse())
  })

  it('uses the expected grid sizes', () => {
    expect(LEVELS.map((l) => `${puzzle(l, 0).rows}x${puzzle(l, 0).cols}`)).toEqual([
      '2x2',
      '2x2',
      '2x2',
      '2x3',
      '3x3',
      '3x3',
    ])
  })

  it('waters whole rows and columns', () => {
    const p = puzzle(4, 0)
    expect(cells(p, 1)).toEqual([3, 4, 5])
    expect(cells(p, 4)).toEqual([2, 5])
    expect(cells(p, 5)).toEqual([])
    expect(water(p, [1, 1, 4])).toEqual([0, 0, 1, 2, 2, 3])
  })

  it('reports more, win and over', () => {
    const p = puzzle(1, 0)
    expect(check(p, [])).toBe('more')
    expect(check(p, [0])).toBe('win')
    expect(check(p, [1])).toBe('over')
    expect(check(p, [0, 0])).toBe('over')
  })
})

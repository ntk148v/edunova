// src/games/garden/rules.ts
export type Puzzle = { rows: number; cols: number; need: number[] }

// Presses per row and per column. Each level keeps a 0 row and a 0 column,
// so one cell needs no water and the count solution is unique.
const LEVELS: readonly (readonly [readonly number[], readonly number[]])[] = [
  [
    [1, 0],
    [0, 0],
  ],
  [
    [1, 0],
    [0, 1],
  ],
  [
    [2, 0],
    [1, 0],
  ],
  [
    [0, 2],
    [1, 0, 1],
  ],
  [
    [1, 0, 2],
    [0, 2, 1],
  ],
  [
    [2, 0, 1],
    [2, 0, 2],
  ],
]

/** level is 1..6. Odd rounds mirror both axes. */
export function puzzle(level: number, round: number): Puzzle {
  const spec = LEVELS[level - 1]
  if (!spec) throw new RangeError(`unknown garden level ${level}`)
  const [rowCounts, colCounts] = round % 2 === 0 ? spec : [[...spec[0]].reverse(), [...spec[1]].reverse()]
  return {
    rows: rowCounts.length,
    cols: colCounts.length,
    need: rowCounts.flatMap((r) => colCounts.map((c) => r + c)),
  }
}

/** Hoses 0..rows-1 are rows. Hoses rows..rows+cols-1 are columns. */
export function cells(p: Puzzle, i: number): number[] {
  if (!Number.isInteger(i) || i < 0 || i >= p.rows + p.cols) return []
  return i < p.rows
    ? Array.from({ length: p.cols }, (_, c) => i * p.cols + c)
    : Array.from({ length: p.rows }, (_, r) => r * p.cols + i - p.rows)
}

export function water(p: Puzzle, history: readonly number[]): number[] {
  const got = p.need.map(() => 0)
  for (const hose of history) {
    for (const cell of cells(p, hose)) got[cell] = (got[cell] ?? 0) + 1
  }
  return got
}

export function check(p: Puzzle, history: readonly number[]): 'win' | 'more' | 'over' {
  const got = water(p, history)
  if (p.need.some((n, i) => (got[i] ?? 0) > n)) return 'over'
  return p.need.every((n, i) => got[i] === n) ? 'win' : 'more'
}

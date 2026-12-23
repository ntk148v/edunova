/** A pad on the 4x3 pond: column 0..3, row 0..2. */
export type Cell = readonly [x: number, y: number]
export type Dir = 'up' | 'down' | 'left' | 'right'

export interface Level {
  start: Cell
  home: Cell
  pads: readonly Cell[]
  flies: readonly Cell[]
  /** The program already queued when the level opens (the broken one). */
  program: readonly Dir[]
}

export const COLS = 4
export const ROWS = 3
export const MAX = 8

const moves: Record<Dir, Cell> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }

export const isDir = (id: string): id is Dir => Object.hasOwn(moves, id)
export const same = (a: Cell, b: Cell) => a[0] === b[0] && a[1] === b[1]
export const step = (c: Cell, d: Dir): Cell => [c[0] + moves[d][0], c[1] + moves[d][1]]
export const onPad = (level: Level, c: Cell) => level.pads.some(p => same(p, c))

const level = (start: Cell, home: Cell, pads: Cell[], flies: Cell[] = [], program: Dir[] = []): Level =>
  ({ start, home, pads, flies, program })

export const FREE = level([0, 1], [3, 1],
  Array.from({ length: COLS * ROWS }, (_, i): Cell => [i % COLS, Math.floor(i / COLS)]),
  [[1, 0], [2, 2]])

export const LEVELS: readonly Level[] = [
  level([0, 1], [2, 1], [[0, 1], [1, 1], [2, 1]]),
  level([0, 2], [2, 0], [[0, 2], [1, 2], [2, 2], [2, 1], [2, 0]]),
  level([0, 1], [3, 1], [[0, 1], [0, 0], [1, 0], [2, 0], [2, 1], [3, 1], [0, 2], [1, 2]]),
  level([0, 1], [3, 1], [[0, 1], [1, 1], [2, 1], [3, 1], [1, 0], [2, 0]], [[1, 0]]),
  level([0, 1], [3, 1], [[0, 1], [1, 1], [2, 1], [3, 1], [1, 0], [2, 2]], [[1, 0], [2, 2]]),
  level([0, 2], [3, 0], [[0, 2], [0, 1], [0, 0], [1, 0], [1, 1], [2, 1], [2, 0], [3, 0], [3, 2]],
    [[0, 0], [2, 1]], ['up', 'up', 'right', 'right', 'down', 'right']),
]

export const clampLevel = (n: number) => Math.min(LEVELS.length, Math.max(1, Math.round(n) || 1))

export interface Step {
  cell: Cell
  water: boolean
  /** Indexes of the fireflies collected up to and including this hop. */
  got: number[]
}

/** Play a whole program from the start. It stops at water, or at home once every firefly is collected. */
export function run(l: Level, program: readonly Dir[]): { steps: Step[]; end: 'home' | 'water' | 'short' } {
  const steps: Step[] = []
  let cell = l.start
  let got: number[] = []
  for (const dir of program) {
    cell = step(cell, dir)
    const water = !onPad(l, cell)
    const fly = l.flies.findIndex(f => same(f, cell))
    if (fly >= 0 && !got.includes(fly)) got = [...got, fly]
    steps.push({ cell, water, got })
    if (water) return { steps, end: 'water' }
    if (same(cell, l.home) && got.length === l.flies.length) return { steps, end: 'home' }
  }
  return { steps, end: 'short' }
}

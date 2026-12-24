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
  /** Bonus rule: each pad sinks once the frog leaves it. */
  sinking?: true
  /** A shorter command strip for the introductory level. */
  slots?: number
}

export const COLS = 4
export const ROWS = 3
export const MAX = 8

const moves: Record<Dir, Cell> = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }

export const isDir = (id: string): id is Dir => Object.hasOwn(moves, id)
export const same = (a: Cell, b: Cell) => a[0] === b[0] && a[1] === b[1]
export const step = (c: Cell, d: Dir): Cell => [c[0] + moves[d][0], c[1] + moves[d][1]]
export const onPad = (level: Level, c: Cell) => level.pads.some(p => same(p, c))
export const inPond = ([x, y]: Cell) => x >= 0 && x < COLS && y >= 0 && y < ROWS

const level = (start: Cell, home: Cell, pads: Cell[], flies: Cell[] = [], program: Dir[] = []): Level =>
  ({ start, home, pads, flies, program })

export const FREE = level([0, 1], [3, 1],
  Array.from({ length: COLS * ROWS }, (_, i): Cell => [i % COLS, Math.floor(i / COLS)]),
  [[1, 0], [2, 2]])

export const LEVELS: readonly Level[] = [
  { ...level([0, 1], [2, 1], [[0, 1], [1, 1], [2, 1]]), slots: 2 },
  level([0, 2], [2, 0], [[0, 2], [1, 2], [2, 2], [2, 1], [2, 0]]),
  level([0, 1], [3, 1], [[0, 1], [0, 0], [1, 0], [2, 0], [2, 1], [3, 1], [0, 2], [1, 2]]),
  level([0, 1], [3, 1], [[0, 1], [1, 1], [2, 1], [3, 1], [1, 0], [2, 0]], [[1, 0]]),
  level([0, 1], [3, 1], [[0, 1], [1, 1], [2, 1], [3, 1], [1, 0], [2, 2]], [[1, 0], [2, 2]]),
  level([0, 2], [3, 0], [[0, 2], [0, 1], [0, 0], [1, 0], [1, 1], [2, 1], [2, 0], [3, 0]],
    [[0, 0], [2, 1]], ['up', 'up', 'right', 'right', 'down', 'right']),
]

/** Optional bonus on sinking pads. The only solution is RRULURR. */
export const SINK: Level = {
  ...level([0, 2], [3, 0], FREE.pads.filter(p => !same(p, [0, 0]) && !same(p, [3, 1])), [[1, 0], [2, 2]]),
  sinking: true,
}

export const clampLevel = (n: number) => Math.min(LEVELS.length, Math.max(1, Math.round(n) || 1))

export interface Step {
  cell: Cell
  water: boolean
  /** Indexes of the fireflies collected up to and including this hop. */
  got: number[]
}

/**
 * Play a whole program from the start. It stops at water, and on the first arrival home:
 * 'short' if flies remain, else 'home' (later commands are unused).
 * On sinking pads it also stops on a pad already left ('sunk').
 */
export function run(l: Level, program: readonly Dir[]): { steps: Step[]; end: 'home' | 'water' | 'short' | 'sunk' } {
  const steps: Step[] = []
  let cell = l.start
  let got: number[] = []
  const left: Cell[] = []
  for (const dir of program.slice(0, l.slots ?? MAX)) {
    if (l.sinking) left.push(cell)
    cell = step(cell, dir)
    if (left.some(p => same(p, cell))) {
      steps.push({ cell, water: true, got })
      return { steps, end: 'sunk' }
    }
    const water = !onPad(l, cell)
    const fly = l.flies.findIndex(f => same(f, cell))
    if (fly >= 0 && !got.includes(fly)) got = [...got, fly]
    steps.push({ cell, water, got })
    if (water) return { steps, end: 'water' }
    if (same(cell, l.home)) {
      if (got.length < l.flies.length) return { steps, end: 'short' }
      return { steps, end: 'home' }
    }
  }
  return { steps, end: 'short' }
}

/**
 * A second line after repeated mistakes on level n (1..6). It follows what the last run did
 * and never spells out the program.
 */
export function hint(n: number, program: readonly Dir[], { steps, end }: ReturnType<typeof run>): string {
  const l = LEVELS[n - 1]!
  if ((steps.at(-1)?.got.length ?? 0) < l.flies.length) {
    return l.flies.length > 1 ? 'Gom cả 2 đom đóm nhé' : 'Ghé đom đóm ở trên'
  }
  if (n === 1) return 'Qua phải hai bước'
  if (end === 'short') return program.length < MAX ? 'Đi tiếp theo lá nhé' : 'Tìm đường ngắn hơn'
  if (n === 2) {
    const before = steps.at(-2)?.cell ?? l.start
    return before[0] === l.home[0] ? 'Rẽ lên theo lá nhé' : 'Đi ngang tới lá cuối'
  }
  return n === 3 ? 'Đi vòng qua chỗ trống' : 'Theo lá tới hoa sen'
}

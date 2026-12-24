// src/games/rail/rules.ts

/** Sides of a tile: 0 N, 1 E, 2 S, 3 W (clockwise). */
export type Dir = 0 | 1 | 2 | 3

export type Tile = {
  readonly ports: readonly [Dir, Dir]
  readonly fixed?: boolean
}

export type Puzzle = {
  readonly cols: number
  readonly rows: number
  /** Row where the ball enters on the left. */
  readonly entry: number
  /** Row where the ball leaves on the right. */
  readonly exit: number
  /** Row-major order. */
  readonly tiles: readonly (Tile | null)[]
  /** Tile indexes. */
  readonly stars: readonly number[]
}

export type Step = { readonly index: number; readonly enter: Dir; readonly leave: Dir }

export type Trace = {
  readonly steps: Step[]
  readonly end: 'gap' | 'miss' | 'win'
  readonly stop: number
}

const tile = (a: Dir, b: Dir): Tile => ({ ports: [a, b] })
const lock = (t: Tile): Tile => ({ ...t, fixed: true })

const H = tile(3, 1)
const V = tile(0, 2)
const NE = tile(0, 1)
const ES = tile(1, 2)
const SW = tile(2, 3)
const WN = tile(3, 0)

export const LEVELS: readonly Puzzle[] = [
  {
    cols: 3,
    rows: 2,
    entry: 0,
    exit: 0,
    stars: [],
    tiles: [lock(H), V, lock(H), null, null, null],
  },
  {
    cols: 3,
    rows: 2,
    entry: 0,
    exit: 1,
    stars: [],
    tiles: [lock(H), ES, null, null, lock(NE), lock(H)],
  },
  {
    cols: 3,
    rows: 2,
    entry: 1,
    exit: 0,
    stars: [],
    tiles: [null, WN, lock(H), lock(H), SW, null],
  },
  {
    cols: 3,
    rows: 3,
    entry: 1,
    exit: 1,
    stars: [0],
    // The lower route reaches the basket but misses the star.
    tiles: [NE, ES, null, SW, WN, lock(H), lock(NE), lock(WN), null],
  },
  {
    cols: 4,
    rows: 2,
    entry: 0,
    exit: 0,
    stars: [5],
    tiles: [lock(H), NE, NE, V, ES, WN, SW, V],
  },
  {
    cols: 4,
    rows: 3,
    entry: 1,
    exit: 1,
    stars: [0, 9],
    tiles: [NE, NE, SW, null, SW, H, NE, lock(H), NE, WN, SW, V],
  },
]

const turn = (d: Dir, by: number): Dir => ((d + by) % 4) as Dir

/** Returns the same puzzle if the tile is missing or fixed. */
export function rotate(p: Puzzle, index: number): Puzzle {
  const target = p.tiles[index]
  if (!target || target.fixed) return p
  const [a, b] = target.ports
  const next: Tile = { ...target, ports: [turn(a, 1), turn(b, 1)] }
  return { ...p, tiles: p.tiles.map((t, i) => (i === index ? next : t)) }
}

export function trace(p: Puzzle): Trace {
  const steps: Step[] = []
  let col = 0
  let row = p.entry
  let enter: Dir = 3

  // A path cannot use more tiles than the board holds.
  while (steps.length < p.tiles.length) {
    const index = row * p.cols + col
    const current = p.tiles[index]
    if (!current || !current.ports.includes(enter)) return { steps, end: 'gap', stop: index }

    const [a, b] = current.ports
    const leave = a === enter ? b : a
    steps.push({ index, enter, leave })

    if (leave === 1 && col === p.cols - 1 && row === p.exit) {
      const missed = p.stars.find((star) => !steps.some((s) => s.index === star))
      return missed === undefined ? { steps, end: 'win', stop: index } : { steps, end: 'miss', stop: missed }
    }

    if (leave === 0) row -= 1
    else if (leave === 1) col += 1
    else if (leave === 2) row += 1
    else col -= 1

    if (col < 0 || col >= p.cols || row < 0 || row >= p.rows) {
      return { steps, end: 'gap', stop: index }
    }
    enter = turn(leave, 2)
  }
  return { steps, end: 'gap', stop: steps[steps.length - 1]?.index ?? 0 }
}

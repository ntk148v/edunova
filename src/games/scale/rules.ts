export type Pan = 'left' | 'right'
export type Basket = { value: number; pan: Pan }
export type Puzzle = {
  /** Carrots already on each pan; these never move. */
  fixed: Record<Pan, number[]>
  /** The row of baskets the child picks from. `pan` is where a tap puts it. */
  row: Basket[]
  /** Exact number of baskets to add to each pan. Null means any number. */
  need: Record<Pan, number | null>
  /** How many different pairs to find: 2 on level 6, 3 in the bonus. */
  pairs: number
}

const left = (...v: number[]): Basket[] => v.map(value => ({ value, pan: 'left' }))
const right = (...v: number[]): Basket[] => v.map(value => ({ value, pan: 'right' }))
const make = (l: number[], r: number[], row: Basket[], nl: number | null, nr: number | null, pairs = 1): Puzzle =>
  ({ fixed: { left: l, right: r }, row, need: { left: nl, right: nr }, pairs })

const levels: Puzzle[][] = [
  [make([], [5], left(2, 5, 7, 4, 3), 1, 0), make([], [8], left(6, 3, 8, 9, 2), 1, 0)],
  [make([], [9], left(2, 4, 8, 5, 3), 2, 0), make([], [11], left(5, 2, 6, 9, 4), 2, 0)],
  [make([6, 4], [], right(7, 5, 2, 3, 9), 0, 2), make([7, 5], [], right(9, 4, 6, 3, 1), 0, 2)],
  [make([12], [7], right(3, 6, 5, 4, 8), 0, 1), make([15], [9], right(4, 8, 6, 5, 7), 0, 1)],
  // Level 5: one basket completes each pan; 8 + ? = 5 + ?
  [make([8], [5], [...left(4, 2, 7), ...right(3, 7, 6)], 1, 1), make([6], [9], [...left(8, 5, 3), ...right(2, 1, 4)], 1, 1)],
  [make([], [13], left(4, 9, 6, 7, 5, 8), 2, 0, 2), make([], [15], left(9, 7, 6, 8, 10, 5), 2, 0, 2)],
]

export const clampLevel = (level: number) => Math.min(6, Math.max(1, Math.round(level) || 1))
export const puzzle = (level: number, round: number): Puzzle => {
  const set = levels[clampLevel(level) - 1]!
  return set[Math.max(0, round) % set.length]!
}

/** Bonus: one basket per pan, three different equalities. Matching baskets are not at matching positions. */
const bonusSet: Puzzle[] = [
  make([8], [5], [...left(6, 1, 4), ...right(7, 9, 4)], 1, 1, 3),
  make([6], [10], [...left(7, 10, 5), ...right(6, 1, 3)], 1, 1, 3),
]
export const pairsPuzzle = (round: number): Puzzle => bonusSet[Math.max(0, round) % bonusSet.length]!

/** Free play: three baskets for each pan. */
export const freeRow: Basket[] = [...left(1, 2, 5), ...right(3, 4, 6)]

export const total = (p: Pick<Puzzle, 'fixed' | 'row'>, on: ReadonlySet<number>, pan: Pan) =>
  p.fixed[pan].reduce((a, b) => a + b, 0) + p.row.reduce((a, b, i) => a + (b.pan === pan && on.has(i) ? b.value : 0), 0)

/** -1 left pan is lower, 1 right pan is lower, 0 level. */
export const tilt = (l: number, r: number) => Math.sign(r - l)

/** Keep a one-carrot difference visible, and the lower pan clear of the basket row. */
export const beamAngle = (l: number, r: number) =>
  tilt(l, r) * (0.045 + 0.095 * Math.min(1, Math.abs(r - l) / 10))

export type Verdict = 'solved' | 'first' | 'repeat' | 'count' | 'heavy' | 'light'

/**
 * A pair is remembered by its numbers, so order never counts.
 * A pair with one basket on each pan is written as its equality, left pan first.
 */
export const pairKey = (p: Puzzle, on: ReadonlySet<number>) => {
  const picks = [...on].map(i => p.row[i]!)
  if (p.pairs > 1 && p.need.left && p.need.right) {
    return (['left', 'right'] as const)
      .map(pan => [...p.fixed[pan], ...picks.filter(b => b.pan === pan).map(b => b.value)].join('+'))
      .join(' = ')
  }
  return picks.map(b => b.value).sort((a, b) => a - b).join('+')
}

/** 'heavy' and 'light' describe the left pan. */
export function check(p: Puzzle, on: ReadonlySet<number>, found: readonly string[]): Verdict {
  for (const pan of ['left', 'right'] as const) {
    const need = p.need[pan]
    if (need !== null && [...on].filter(i => p.row[i]!.pan === pan).length !== need) return 'count'
  }
  const l = total(p, on, 'left')
  const r = total(p, on, 'right')
  if (l !== r) return l > r ? 'heavy' : 'light'
  if (p.pairs === 1) return 'solved'
  const key = pairKey(p, on)
  if (found.includes(key)) return 'repeat'
  return found.length + 1 >= p.pairs ? 'solved' : 'first'
}

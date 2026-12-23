/** Mỗi miếng gỗ mang một hình và một màu cố định: hình luôn đủ để phân biệt, không cần màu. */
export type Kind = 'circle' | 'square' | 'triangle' | 'star'

export const kinds: Kind[] = ['circle', 'square', 'triangle', 'star']
export const names: Record<Kind, string> = { circle: 'tròn', square: 'vuông', triangle: 'tam giác', star: 'ngôi sao' }
export const SLOTS = 6

/** How the row is built: a repeating unit, the same with holes inside, or one half mirrored. */
export type Mode = 'repeat' | 'repair' | 'mirror'

interface Level {
  mode: Mode
  /** Indexes into the round's four kinds. Mirror levels give the left half. */
  unit: number[]
  /** Blank sets to choose from, one per round in turn. */
  blanks: number[][]
  /** Wrong pieces on the mat: the rest of the unit, one new piece, or every other kind. */
  decoys: 'unit' | 'one' | 'all'
}

/**
 * Six levels, each harder than the one before. Every blank has a visible twin that
 * decides it: the same place in another unit, or its mirror partner.
 */
const levels: Level[] = [
  { mode: 'repeat', unit: [0, 1], blanks: [[5]], decoys: 'unit' },
  { mode: 'repeat', unit: [0, 1], blanks: [[4, 5]], decoys: 'one' },
  { mode: 'repeat', unit: [0, 0, 1], blanks: [[4, 5]], decoys: 'one' },
  { mode: 'repeat', unit: [0, 1, 2], blanks: [[4, 5]], decoys: 'all' },
  { mode: 'repair', unit: [0, 1, 2], blanks: [[1, 3], [2, 4], [2, 3]], decoys: 'all' },
  { mode: 'mirror', unit: [0, 1, 2], blanks: [[3, 4, 5]], decoys: 'all' },
]
export const LEVELS = levels.length

export interface Puzzle {
  mode: Mode
  /** Miếng gỗ đúng cho từng ô trên cầu. */
  row: Kind[]
  /** Các ô trẻ cần lát, theo thứ tự trên cầu. */
  blanks: number[]
  /** Các miếng gỗ chờ trên chiếu, đã xếp theo vị trí. */
  tray: Kind[]
}

/** Cue key for a level: the pattern prompt, the repair prompt or the mirror prompt. */
export function cueFor(level: number) {
  const { mode } = levels[clamp(level) - 1]!
  return mode === 'repeat' ? 'bridge.pattern' : mode === 'repair' ? 'bridge.repair' : 'bridge.mirror'
}

/** Round `round` at level `level` (1..6). Pure: the same input always gives the same puzzle. */
export function puzzle(level: number, round: number): Puzzle {
  const { mode, unit, blanks: sets, decoys } = levels[clamp(level) - 1]!
  const turn = Math.max(0, Math.trunc(round) || 0)
  const pick = (i: number) => kinds[(turn + i) % kinds.length]!
  const row = mode === 'mirror'
    ? [...unit, ...[...unit].reverse()].map(pick)
    : Array.from({ length: SLOTS }, (_, i) => pick(unit[i % unit.length]!))
  const blanks = sets[turn % sets.length]!
  const needed = blanks.map(i => row[i]!)
  const extra = decoys === 'unit' ? unit.map(pick).filter(k => !needed.includes(k))
    : decoys === 'one' ? [pick(Math.max(...unit) + 1)]
      : kinds.filter(k => !needed.includes(k))
  const tray = [...needed, ...extra]
  const shift = turn % tray.length
  return { mode, row, blanks, tray: [...tray.slice(shift), ...tray.slice(0, shift)] }
}

/** Rules decide before any snap: only the expected piece fits an open blank. */
export function place(p: Puzzle, filled: (Kind | null)[], slot: number, kind: Kind): 'fit' | 'miss' | 'closed' {
  if (!p.blanks.includes(slot) || filled[slot]) return 'closed'
  return p.row[slot] === kind ? 'fit' : 'miss'
}

export function complete(p: Puzzle, filled: (Kind | null)[]) {
  return p.blanks.every(i => filled[i] === p.row[i])
}

/** A requested level, kept within 1..6. */
export function clamp(level: number) {
  return Math.min(Math.max(Math.trunc(level) || 1, 1), LEVELS)
}

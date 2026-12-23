/** Mỗi miếng gỗ mang một hình và một màu cố định: hình luôn đủ để phân biệt, không cần màu. */
export type Kind = 'circle' | 'square' | 'triangle' | 'star'

export const kinds: Kind[] = ['circle', 'square', 'triangle', 'star']
export const names: Record<Kind, string> = { circle: 'tròn', square: 'vuông', triangle: 'tam giác', star: 'ngôi sao' }
export const SLOTS = 6

/** Từ dễ đến khó: mẫu xen kẽ AB, rồi AAB, rồi ABC; ô trống luôn ở cuối cầu. */
const levels = [
  { unit: [0, 1], blanks: 1 },
  { unit: [0, 1], blanks: 2 },
  { unit: [0, 0, 1], blanks: 2 },
  { unit: [0, 1, 2], blanks: 3 },
]
export const CAP = levels.length - 1

export interface Puzzle {
  /** Miếng gỗ đúng cho từng ô trên cầu. */
  row: Kind[]
  /** Các ô trẻ cần lát, theo thứ tự trên cầu. */
  blanks: number[]
  /** Các miếng gỗ chờ trên chiếu, đã xếp theo vị trí. */
  tray: Kind[]
}

/** Lượt thứ `round` ở mức `level`. Hàm thuần: cùng đầu vào luôn cho cùng câu đố. */
export function puzzle(level: number, round: number): Puzzle {
  const { unit, blanks: count } = levels[clamp(level)]!
  const pick = (i: number) => kinds[(round + i) % kinds.length]!
  const row = Array.from({ length: SLOTS }, (_, i) => pick(unit[i % unit.length]!))
  const blanks = Array.from({ length: count }, (_, i) => SLOTS - count + i)
  const used = new Set(unit)
  // One blank: the other unit piece is the only, gentlest choice. More blanks: a new piece joins.
  const extra = count === 1 ? row[blanks[0]! - 1]! : pick(Math.max(...used) + 1)
  const tray = [...blanks.map(i => row[i]!), extra]
  const turn = round % tray.length
  return { row, blanks, tray: [...tray.slice(turn), ...tray.slice(0, turn)] }
}

/** Rules decide before any snap: only the expected piece fits an open blank. */
export function place(p: Puzzle, filled: (Kind | null)[], slot: number, kind: Kind): 'fit' | 'miss' | 'closed' {
  if (!p.blanks.includes(slot) || filled[slot]) return 'closed'
  return p.row[slot] === kind ? 'fit' : 'miss'
}

export function complete(p: Puzzle, filled: (Kind | null)[]) {
  return p.blanks.every(i => filled[i] === p.row[i])
}

/**
 * Mức của lượt sau khi trẻ bấm chơi lại. Tự làm trọn vẹn thì khó hơn một bậc,
 * có giúp thì dễ lại một bậc, lượt bị gián đoạn không đổi mức.
 */
export function nextLevel(level: number, round: { hinted: boolean; interrupted: boolean }) {
  if (round.interrupted) return clamp(level)
  return clamp(round.hinted ? level - 1 : level + 1)
}

function clamp(level: number) {
  return Math.min(Math.max(Math.trunc(level) || 0, 0), CAP)
}

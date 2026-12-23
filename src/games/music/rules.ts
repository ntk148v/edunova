/**
 * Quy tắc thuần cho trò "Dàn nhạc tí hon".
 * Nova gõ mẫu trên ba chiếc trống, bé nghe rồi gõ lại theo thứ tự, hoặc ngược lại ở các màn sau.
 */

/** Ba chiếc trống: 0 Trâu, 1 Ếch, 2 Gà. */
export type Drum = 0 | 1 | 2

export const MIN_LENGTH = 2
export const MAX_LENGTH = 6
export const LEVELS = 6

export interface Level {
  /** Number of beats in the example. */
  length: number
  /** The child plays the example from the last beat back to the first. */
  reverse: boolean
}

// Màn 1–3: gõ lại xuôi 2, 3, 4 tiếng. Màn 4–6: gõ ngược 4, 5, 6 tiếng.
const levels: readonly Level[] = [
  { length: 2, reverse: false },
  { length: 3, reverse: false },
  { length: 4, reverse: false },
  { length: 4, reverse: true },
  { length: 5, reverse: true },
  { length: 6, reverse: true },
]

/** The 1-based level, clamped to 1..6. */
export const clampLevel = (level: number) =>
  Math.min(LEVELS, Math.max(1, Number.isFinite(level) ? Math.round(level) : 1))

export const levelOf = (level: number): Level => levels[clampLevel(level) - 1]!

const clamp = (length: number) =>
  Math.min(MAX_LENGTH, Math.max(MIN_LENGTH, Number.isFinite(length) ? Math.round(length) : MIN_LENGTH))

const drums = [0, 1, 2] as const

export interface PatternOptions {
  /** Make the first and last beats differ, so playing it backwards really changes the first tap. */
  reverse?: boolean
  /** Try not to repeat this pattern, e.g. the previous round. */
  avoid?: readonly Drum[]
}

function build(length: number, random: () => number, reverse: boolean): Drum[] {
  const pattern: Drum[] = []
  for (let i = 0; i < length; i++) {
    let choices: Drum[] = drums.filter(drum => drum !== pattern[i - 1])
    if (i === length - 1 && i > 0) {
      if (reverse) choices = choices.filter(drum => drum !== pattern[0])
      // Four beats or more always use all three drums, so a long pattern is never a plain back-and-forth.
      const missing = drums.filter(drum => !pattern.includes(drum))
      if (length >= 4 && missing.length) choices = missing
    }
    const pick = Math.min(choices.length - 1, Math.max(0, Math.floor(random() * choices.length)))
    pattern.push(choices[pick]!)
  }
  return pattern
}

/**
 * Tạo mẫu gồm `length` tiếng trống (giới hạn 2–6).
 * Không có hai tiếng liền nhau trên cùng một trống: ngón tay trước camera luôn phải di chuyển.
 * `random` trả về số trong [0, 1).
 */
export function makePattern(length: number, random: () => number = Math.random, options: PatternOptions = {}): Drum[] {
  const size = clamp(length)
  const reverse = !!options.reverse
  let pattern = build(size, random, reverse)
  const same = (p: readonly Drum[]) => !!options.avoid && p.length === options.avoid.length && p.every((d, i) => d === options.avoid![i])
  for (let tries = 0; tries < 8 && same(pattern); tries++) pattern = build(size, random, reverse)
  return pattern
}

/** The order the child must play: the example itself, or the example backwards. */
export const expected = (pattern: readonly Drum[], reverse: boolean): Drum[] =>
  reverse ? [...pattern].reverse() : [...pattern]

/** Kết quả một lần gõ: đúng và còn tiếp, đúng và xong mẫu, hay sai trống. */
export type Press = 'next' | 'complete' | 'wrong'

/** Kiểm tra lần gõ thứ `step` (tính từ 0) so với thứ tự cần gõ. */
export function press(order: readonly Drum[], step: number, drum: Drum): Press {
  if (step < 0 || step >= order.length || order[step] !== drum) return 'wrong'
  return step + 1 === order.length ? 'complete' : 'next'
}

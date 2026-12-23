/**
 * Quy tắc thuần cho trò "Dàn nhạc tí hon".
 * Nova gõ mẫu trên ba chiếc trống, bé nghe rồi gõ lại theo thứ tự.
 */

/** Ba chiếc trống: 0 Trâu, 1 Ếch, 2 Gà. */
export type Drum = 0 | 1 | 2

export const MIN_LENGTH = 2
export const MAX_LENGTH = 4

const clamp = (length: number) =>
  Math.min(MAX_LENGTH, Math.max(MIN_LENGTH, Number.isFinite(length) ? Math.round(length) : MIN_LENGTH))

/**
 * Tạo mẫu gồm `length` tiếng trống (giới hạn 2–4).
 * Không có hai tiếng liền nhau trên cùng một trống: ngón tay trước camera luôn phải di chuyển.
 * `random` trả về số trong [0, 1).
 */
export function makePattern(length: number, random: () => number = Math.random): Drum[] {
  const pattern: Drum[] = []
  for (let i = 0; i < clamp(length); i++) {
    const choices = ([0, 1, 2] as const).filter(drum => drum !== pattern[i - 1])
    const pick = Math.min(choices.length - 1, Math.max(0, Math.floor(random() * choices.length)))
    pattern.push(choices[pick]!)
  }
  return pattern
}

/** Kết quả một lần gõ: đúng và còn tiếp, đúng và xong mẫu, hay sai trống. */
export type Press = 'next' | 'complete' | 'wrong'

/** Kiểm tra lần gõ thứ `step` (tính từ 0) so với mẫu. */
export function press(pattern: readonly Drum[], step: number, drum: Drum): Press {
  if (step < 0 || step >= pattern.length || pattern[step] !== drum) return 'wrong'
  return step + 1 === pattern.length ? 'complete' : 'next'
}

export interface Round {
  done: boolean
  hinted: boolean
  interrupted: boolean
}

/**
 * Độ dài mẫu cho lượt chơi lại. Tự làm đúng trọn vẹn thì dài thêm một tiếng (tối đa 4).
 * Lượt có gợi ý thì lùi một tiếng (tối thiểu 2). Lượt bị gián đoạn hoặc chưa xong giữ nguyên.
 */
export function nextLength(length: number, round: Round): number {
  if (round.interrupted || !round.done) return clamp(length)
  return clamp(round.hinted ? length - 1 : length + 1)
}

/**
 * Bốn lượt của Bữa tiệc thỏ con, theo thiết kế đã duyệt:
 * - demo  (Khám phá): một đĩa, một củ, Nova làm mẫu.
 * - pair  (Có hướng dẫn): hai bạn hai củ, mỗi đĩa một củ.
 * - spare (Thử lại với bố cục mới): ba bạn ngồi vị trí khác, bốn củ,
 *   mỗi đĩa một củ và giỏ còn đúng một củ khi chuông rung.
 * - share (Mở rộng): chia đều bốn củ cho hai bạn, mỗi đĩa hai củ.
 */

/** Tên bốn lượt chơi của bữa tiệc. */
export type Round = 'demo' | 'pair' | 'spare' | 'share'

/** Vị trí một bạn ngồi, theo tỉ lệ khung cảnh 1200×720 (0–1). */
export interface Seat {
  x: number
  y: number
}

/** Cấu hình một lượt: số đĩa, số củ, số củ cần trên mỗi đĩa và chỗ ngồi. */
export interface RoundConfig {
  round: Round
  /** Số đĩa, cũng là số bạn tham dự lượt này. */
  plates: number
  /** Tổng số củ cà rốt trong giỏ lúc bắt đầu. */
  carrots: number
  /** Số củ mỗi đĩa cần có khi rung chuông. */
  perPlate: number
  /** Chỗ ngồi của các bạn, theo thứ tự đĩa 1, 2, 3. */
  seats: Seat[]
}

/** Khai báo bốn lượt theo cặp (đĩa, củ, cần mỗi đĩa): (1,1,1), (2,2,1), (3,4,1), (2,4,2). */
export const rounds: Record<Round, RoundConfig> = {
  demo: {
    round: 'demo',
    plates: 1,
    carrots: 1,
    perPlate: 1,
    seats: [{ x: 0.5, y: 0.74 }],
  },
  pair: {
    round: 'pair',
    plates: 2,
    carrots: 2,
    perPlate: 1,
    seats: [
      { x: 0.3, y: 0.74 },
      { x: 0.7, y: 0.74 },
    ],
  },
  // Ba bạn ngồi ở vị trí khác hai lượt trước, xen kẽ cao thấp quanh chiếc bàn dài.
  spare: {
    round: 'spare',
    plates: 3,
    carrots: 4,
    perPlate: 1,
    seats: [
      { x: 0.2, y: 0.64 },
      { x: 0.5, y: 0.8 },
      { x: 0.8, y: 0.64 },
    ],
  },
  share: {
    round: 'share',
    plates: 2,
    carrots: 4,
    perPlate: 2,
    seats: [
      { x: 0.32, y: 0.76 },
      { x: 0.68, y: 0.76 },
    ],
  },
}

/** Đọc cấu hình của một lượt. */
export function roundConfig(round: Round): RoundConfig {
  return rounds[round]
}

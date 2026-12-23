/**
 * Bốn lượt của Bữa tiệc thỏ con, theo thiết kế đã duyệt:
 * - demo  (Khám phá): một đĩa, một củ, Nova làm mẫu.
 * - pair  (Có hướng dẫn): hai bạn hai củ, mỗi đĩa một củ.
 * - spare (Thử lại với bố cục mới): ba bạn ngồi vị trí khác, bốn củ,
 *   mỗi đĩa một củ và giỏ còn đúng một củ khi chuông rung.
 * - share (Mở rộng): chia đều bốn củ cho hai bạn, mỗi đĩa hai củ.
 */

/** Tên bốn lượt chơi của bữa tiệc (bản thí điểm ?pilot). */
export type Round = 'demo' | 'pair' | 'spare' | 'share'
/** Mọi bố cục, gồm ba bố cục chỉ có ở sáu màn thường. */
export type Stage = Round | 'trio' | 'extra' | 'six'

/** Vị trí một bạn ngồi, theo tỉ lệ khung cảnh 1200×720 (0–1). */
export interface Seat {
  x: number
  y: number
}

/** Cấu hình một lượt: số đĩa, số củ, số củ cần trên mỗi đĩa và chỗ ngồi. */
export interface RoundConfig {
  round: Stage
  /** Số đĩa, cũng là số bạn tham dự lượt này. */
  plates: number
  /** Tổng số củ cà rốt trong giỏ lúc bắt đầu. */
  carrots: number
  /** Số củ mỗi đĩa cần có khi rung chuông. */
  perPlate: number
  /** Chỗ ngồi của các bạn, theo thứ tự đĩa 1, 2, 3. */
  seats: Seat[]
}

/** Ba bạn xen kẽ cao thấp (spare, trio, six) và hai bạn chia đều (share, extra) dùng chung chỗ ngồi. */
const spareSeats: Seat[] = [{ x: 0.2, y: 0.64 }, { x: 0.5, y: 0.8 }, { x: 0.8, y: 0.64 }]
const shareSeats: Seat[] = [{ x: 0.32, y: 0.76 }, { x: 0.68, y: 0.76 }]

/**
 * Bốn lượt cũ theo (đĩa, củ, cần mỗi đĩa): (1,1,1), (2,2,1), (3,4,1), (2,4,2);
 * thêm trio (3,3,1), extra (2,5,2), six (3,6,2) dùng lại đúng chỗ ngồi của spare và share.
 */
export const rounds: Record<Stage, RoundConfig> = {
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
    seats: spareSeats,
  },
  share: {
    round: 'share',
    plates: 2,
    carrots: 4,
    perPlate: 2,
    seats: shareSeats,
  },
  trio: {
    round: 'trio',
    plates: 3,
    carrots: 3,
    perPlate: 1,
    seats: spareSeats,
  },
  extra: {
    round: 'extra',
    plates: 2,
    carrots: 5,
    perPlate: 2,
    seats: shareSeats,
  },
  six: {
    round: 'six',
    plates: 3,
    carrots: 6,
    perPlate: 2,
    seats: spareSeats,
  },
}

/** Đọc cấu hình của một lượt. */
export function roundConfig(round: Stage): RoundConfig {
  return rounds[round]
}

/** Một màn thường: bố cục, nhiệm vụ ghi vào kết quả và câu giao việc. */
export interface Level {
  round: Stage
  task: 'pair' | 'spare' | 'share'
  prompt: string
}

/**
 * Sáu màn thường, khó dần: mỗi bạn một củ (2 rồi 3 bạn), một củ còn dư,
 * rồi chia đều hai củ mỗi bạn (dư một củ, rồi ba bạn sáu củ).
 */
export const levels: readonly Level[] = [
  { round: 'pair', task: 'pair', prompt: 'picnic.pair' },
  { round: 'trio', task: 'pair', prompt: 'picnic.trio' },
  { round: 'spare', task: 'spare', prompt: 'picnic.spare' },
  { round: 'share', task: 'share', prompt: 'picnic.share' },
  { round: 'extra', task: 'share', prompt: 'picnic.extra' },
  { round: 'six', task: 'share', prompt: 'picnic.six' },
]

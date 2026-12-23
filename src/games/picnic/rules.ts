import type { Stage } from './rounds'
import { roundConfig } from './rounds'

/**
 * Bảng trạng thái bữa tiệc của một lượt.
 * `positions` lưu vị trí từng củ theo id (bắt đầu từ 0):
 * 0 là giỏ, 1–3 là đĩa của bạn thứ nhất, thứ hai, thứ ba.
 */
export interface Board {
  round: Stage
  positions: number[]
}

/**
 * Bắt đầu một lượt: mọi củ cà rốt còn trong giỏ.
 * Hàm thuần, không dùng trạng thái bên ngoài.
 */
export function start(round: Stage): Board {
  const { carrots } = roundConfig(round)
  return { round, positions: Array.from({ length: carrots }, () => 0) }
}

/**
 * Chuyển một củ sang đĩa hoặc trả về giỏ. Trả về bảng mới, không sửa bảng cũ.
 * Đầu vào sai (id củ hoặc đích không tồn tại) giữ nguyên bảng.
 * Cho phép đặt dư lên một đĩa; chỉ chuông mới so sánh số củ khi bé mời ăn.
 */
export function move(b: Board, carrot: number, to: number): Board {
  const { carrots, plates } = roundConfig(b.round)
  const validCarrot = Number.isInteger(carrot) && carrot >= 0 && carrot < carrots
  const validTarget = Number.isInteger(to) && to >= 0 && to <= plates
  if (!validCarrot || !validTarget || b.positions[carrot] === to) {
    return b
  }
  const positions = b.positions.slice()
  positions[carrot] = to
  return { round: b.round, positions }
}

/**
 * Chỗ của củ thứ `index` trong `n` củ cùng nằm ở giỏ hoặc một đĩa, so với tâm chỗ đặt.
 * Tới bốn củ giữ đúng cách xếp cũ thành một hàng; năm, sáu củ xếp hai hàng gọn hơn.
 */
export function spot(n: number, index: number): { dx: number; dy: number; width: number; row: number; rank: number } {
  if (n <= 4) {
    const rank = index - (n - 1) / 2
    const gap = n < 3 ? 72 : n === 3 ? 62 : 50
    return { dx: rank * gap, dy: Math.abs(rank) * 5, width: n > 2 ? 86 : 101, row: 0, rank }
  }
  const back = Math.ceil(n / 2)
  const row = index < back ? 0 : 1
  const cols = row ? n - back : back
  const rank = (row ? index - back : index) - (cols - 1) / 2
  // When both rows are full, the front row shifts a little so every carrot shows.
  return { dx: rank * 50 + (row && cols === back ? 14 : 0), dy: row ? 14 : -16, width: 78, row, rank }
}

/**
 * Rung chuông: lúc này mới so sánh số củ trên từng đĩa với mức cần.
 * Mỗi đĩa phải có đúng số củ cần; phần còn lại tự nằm lại giỏ
 * (lượt spare vì vậy luôn còn đúng một củ trong giỏ khi xong).
 */
export function ring(b: Board): 'retry' | 'done' {
  const { carrots, plates, perPlate } = roundConfig(b.round)
  if (b.positions.length !== carrots) {
    return 'retry'
  }
  for (let plate = 1; plate <= plates; plate += 1) {
    let onPlate = 0
    for (const at of b.positions) {
      if (at === plate) {
        onPlate += 1
      }
    }
    if (onPlate !== perPlate) {
      return 'retry'
    }
  }
  return 'done'
}

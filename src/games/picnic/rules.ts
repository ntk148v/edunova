import type { Round } from './rounds'
import { roundConfig } from './rounds'

/**
 * Bảng trạng thái bữa tiệc của một lượt.
 * `positions` lưu vị trí từng củ theo id (bắt đầu từ 0):
 * 0 là giỏ, 1–3 là đĩa của bạn thứ nhất, thứ hai, thứ ba.
 */
export interface Board {
  round: Round
  positions: number[]
}

/**
 * Bắt đầu một lượt: mọi củ cà rốt còn trong giỏ.
 * Hàm thuần, không dùng trạng thái bên ngoài.
 */
export function start(round: Round): Board {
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

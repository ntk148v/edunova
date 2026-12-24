import type { PlayState } from '../runtime/contract'

export const LEVELS = 6

export const bonusLabels: Partial<Record<string, string>> = {
  silk: 'Cứu ba bạn',
  scale: 'Ghép ba cặp',
  frog: 'Lá chìm',
}

/**
 * Short Vietnamese labels under each number in the "Chọn màn" picker, six per game, from easy to hard.
 * Only games listed here have levels.
 */
export const levelLabels: Record<string, readonly string[]> = {
  rail: ['Nối ray', 'Khúc cua', 'Lên cao', 'Qua sao', 'Đường vòng', 'Hai sao'],
  words: ['Theo mẫu', 'Nghe tên', 'Chữ thừa', 'Nhìn dấu', 'Ghép tên', 'Hai tranh'],
  garden: ['Giọt đầu', 'Hàng và cột', 'Tưới hai lần', 'Giao nhau', 'Chín cây', 'Vườn hoa'],
  detective: ['Hỏi Nova', 'Nhìn kỹ', 'Hai dấu hiệu', 'Chia đôi', 'Sáu người bạn', 'Hỏi khéo'],
  scale: ['Cùng số', 'Ghép hai giỏ', 'So hai tổng', 'Tìm giỏ thiếu', 'Cân hai bên', 'Hai cách'],
  frog: ['Hai bước', 'Rẽ hướng', 'Tránh ô trống', 'Bắt đom đóm', 'Hai đom đóm', 'Sửa lệnh'],
  silk: ['Thắp đèn', 'Đu dây', 'Giỏ gà con', 'Vượt sông', 'Cứu hai bạn', 'Tiết kiệm tơ'],
  picnic: ['2 bạn, 2 củ', '3 bạn, 3 củ', '3 bạn, 4 củ', '2 bạn, 4 củ', '2 bạn, 5 củ', '3 bạn, 6 củ'],
  bubbles: ['Đếm 2 quả', 'Đếm 3 quả', 'Đếm 4 quả', 'Chọc 2 hình', 'Chọc 3 hình', 'Chọc 4 hình'],
  house: ['Hình tròn', 'Hình vuông', 'Hình tam giác', 'Ghép 2 khối', 'Ghép 3 khối', 'Ghép 4 khối'],
  bridge: ['Lát 1 ô', 'Lát 2 ô', 'Hai hình giống nhau', 'Ba hình khác nhau', 'Sửa giữa cầu', 'Soi gương'],
  music: ['Gõ 2 tiếng', 'Gõ 3 tiếng', 'Gõ 4 tiếng', 'Gõ ngược 4', 'Gõ ngược 5', 'Gõ ngược 6'],
}

export const hasLevels = (game: string) => Object.hasOwn(levelLabels, game)

export interface NextStep {
  label: 'Thử thách' | 'Màn tiếp' | 'Chơi lại'
  level: number
}

/**
 * The board button of a levelled game. Free play starts level 1. A finished level moves on,
 * helped or not. An interrupted round and the last level play the same level again. Never automatic.
 */
export function nextStep(state: PlayState): NextStep | null {
  if (state.task === 'free') return { label: 'Thử thách', level: 1 }
  if (!state.done || state.level === undefined) return null
  if (state.interrupted || state.level >= LEVELS) return { label: 'Chơi lại', level: state.level }
  return { label: 'Màn tiếp', level: state.level + 1 }
}

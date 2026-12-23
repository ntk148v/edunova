/**
 * Quy tắc thuần cho trò "Ngôi nhà hình khối" ở chế độ có hướng dẫn.
 * Bé chọn một khối gỗ; chỉ khối hình tròn khớp ô cửa sổ.
 */

export type Shape = 'circle' | 'square' | 'triangle' | 'diamond'

/** Kết quả khi bé chọn một hình: khớp ô cửa hoặc thử lại. */
export type Fit = 'fit' | 'retry'

/**
 * Kiểm tra hình trước khi hiệu ứng khớp chạy. Hàm thuần, không có trạng thái.
 * Chỉ hình tròn khớp; hình vuông và tam giác cho bé thử lại,
 * kể cả khi cùng màu hay cùng kích thước.
 */
export function choose(shape: Shape): Fit {
  return shape === 'circle' ? 'fit' : 'retry'
}

/** A shaped hole on the cottage: the door, the attic under the roof, or one of the two windows. */
export type Socket = 'door' | 'roof' | 'left' | 'right'
export type Step = { shape: Shape; socket: Socket }
export type Plan = { steps: Step[]; pieces: Shape[]; size: number }

export const LEVELS = 6
/** Pieces on the mat. Seven spots, so up to seven pieces never share one. */
export const SPOTS = 7

const step = (shape: Shape, socket: Socket): Step => ({ shape, socket })

/**
 * Levels 2..6, each with two variants that alternate on replay. `extra` pieces follow the goal pieces
 * as distractors; the diamond looks like a square but fits nothing.
 */
const levels: { size: number; variants: { steps: Step[]; extra: Shape[] }[] }[] = [
  { size: 96, variants: [
    { steps: [step('square', 'door')], extra: ['circle', 'triangle', 'circle'] },
    { steps: [step('square', 'door')], extra: ['triangle', 'circle', 'triangle'] },
  ] },
  { size: 90, variants: [
    { steps: [step('triangle', 'roof')], extra: ['square', 'circle', 'diamond', 'square'] },
    { steps: [step('triangle', 'roof')], extra: ['diamond', 'square', 'circle', 'circle'] },
  ] },
  { size: 84, variants: [
    { steps: [step('square', 'door'), step('triangle', 'roof')], extra: ['circle', 'diamond', 'circle'] },
    { steps: [step('triangle', 'roof'), step('circle', 'door')], extra: ['square', 'diamond', 'square'] },
  ] },
  { size: 84, variants: [
    { steps: [step('circle', 'left'), step('triangle', 'roof'), step('square', 'door')], extra: ['diamond', 'square', 'circle'] },
    { steps: [step('square', 'right'), step('circle', 'door'), step('triangle', 'roof')], extra: ['diamond', 'circle', 'triangle'] },
  ] },
  { size: 84, variants: [
    { steps: [step('circle', 'right'), step('triangle', 'roof'), step('circle', 'left'), step('square', 'door')],
      extra: ['diamond', 'triangle', 'square'] },
    { steps: [step('square', 'door'), step('circle', 'left'), step('square', 'right'), step('triangle', 'roof')],
      extra: ['diamond', 'circle', 'triangle'] },
  ] },
]

/** The goal and pieces of a level from 2 to 6; `replay` counts earlier plays of the same level. */
export function plan(level: number, replay: number): Plan {
  const { size, variants } = levels[level - 2]!
  const { steps, extra } = variants[replay % variants.length]!
  return { steps, pieces: [...steps.map((s) => s.shape), ...extra], size }
}

/** A sequence step accepts only its own shape; colour, size and the other slots do not matter. */
export function place(steps: Step[], filled: number, shape: Shape): Fit {
  return steps[filled]?.shape === shape ? 'fit' : 'retry'
}

/** Distinct mat spots for `count` pieces. The step of 3 is coprime with 7, so spots never repeat. */
export function spots(count: number, level: number, replay: number): number[] {
  return Array.from({ length: count }, (_, i) => (i * 3 + replay * 2 + level) % SPOTS)
}

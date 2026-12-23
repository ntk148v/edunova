/**
 * Sáu màn thử thách của "Bong bóng sắc màu", khó dần.
 * Màn 1–3: đếm (làm vỡ đúng 2, 3, 4 quả). Màn 4–6: làm vỡ các hình theo đúng thứ tự mẫu
 * (2, 3, 4 hình) giữa các quả nhiễu; màn 6 có một hình lặp lại.
 * Mỗi màn có hai bố cục; chơi lại cùng màn sẽ đổi bố cục.
 */

export type Point = { x: number; y: number }
export type Mark = 'circle' | 'star' | 'heart' | 'triangle' | 'square' | 'moon'

export const markNames: Record<Mark, string> = {
  circle: 'hình tròn', star: 'ngôi sao', heart: 'trái tim',
  triangle: 'tam giác', square: 'hình vuông', moon: 'mặt trăng',
}

export interface CountLevel {
  kind: 'count'
  /** Bubbles to pop before ringing the bell. */
  target: number
  radius: number
  prompt: string
  layouts: Point[][]
}

export interface OrderLevel {
  kind: 'order'
  radius: number
  prompt: string
  layouts: { pattern: Mark[]; bubbles: [Mark, Point][] }[]
}

export type Level = CountLevel | OrderLevel

export const levels: readonly Level[] = [
  // Màn 1 giữ nguyên lượt thử thách cũ: vỡ 2 quả trong 3 quả, chơi lại thì 2 trong 4 quả.
  { kind: 'count', target: 2, radius: 95, prompt: 'bubbles.count', layouts: [
    [{ x: 270, y: 320 }, { x: 600, y: 260 }, { x: 930, y: 320 }],
    [{ x: 220, y: 330 }, { x: 480, y: 230 }, { x: 740, y: 320 }, { x: 990, y: 240 }],
  ] },
  { kind: 'count', target: 3, radius: 90, prompt: 'bubbles.three', layouts: [
    [{ x: 220, y: 300 }, { x: 470, y: 190 }, { x: 720, y: 300 }, { x: 980, y: 200 }],
    [{ x: 240, y: 200 }, { x: 500, y: 310 }, { x: 760, y: 200 }, { x: 1000, y: 230 }],
  ] },
  { kind: 'count', target: 4, radius: 80, prompt: 'bubbles.four', layouts: [
    [{ x: 200, y: 190 }, { x: 470, y: 170 }, { x: 740, y: 190 }, { x: 1010, y: 190 },
      { x: 300, y: 430 }, { x: 560, y: 420 }],
    [{ x: 250, y: 180 }, { x: 520, y: 200 }, { x: 790, y: 170 }, { x: 1030, y: 220 },
      { x: 180, y: 440 }, { x: 450, y: 450 }],
  ] },
  { kind: 'order', radius: 88, prompt: 'bubbles.order', layouts: [
    { pattern: ['star', 'heart'], bubbles: [
      ['heart', { x: 230, y: 290 }], ['circle', { x: 490, y: 190 }],
      ['star', { x: 740, y: 280 }], ['triangle', { x: 1000, y: 210 }],
    ] },
    { pattern: ['circle', 'moon'], bubbles: [
      ['moon', { x: 220, y: 200 }], ['heart', { x: 470, y: 320 }],
      ['square', { x: 720, y: 200 }], ['circle', { x: 980, y: 240 }],
    ] },
  ] },
  { kind: 'order', radius: 82, prompt: 'bubbles.order', layouts: [
    { pattern: ['heart', 'circle', 'star'], bubbles: [
      ['star', { x: 200, y: 200 }], ['triangle', { x: 450, y: 170 }], ['heart', { x: 700, y: 200 }],
      ['moon', { x: 960, y: 190 }], ['circle', { x: 330, y: 440 }],
    ] },
    { pattern: ['triangle', 'star', 'square'], bubbles: [
      ['square', { x: 220, y: 190 }], ['heart', { x: 480, y: 210 }], ['triangle', { x: 740, y: 180 }],
      ['star', { x: 1000, y: 220 }], ['circle', { x: 480, y: 450 }],
    ] },
  ] },
  // Màn 6: một hình xuất hiện hai lần trong mẫu và có hai quả mang hình đó.
  { kind: 'order', radius: 78, prompt: 'bubbles.order', layouts: [
    { pattern: ['star', 'heart', 'star', 'moon'], bubbles: [
      ['moon', { x: 190, y: 190 }], ['star', { x: 440, y: 170 }], ['circle', { x: 690, y: 190 }],
      ['heart', { x: 950, y: 180 }], ['star', { x: 280, y: 430 }], ['triangle', { x: 540, y: 430 }],
    ] },
    { pattern: ['circle', 'square', 'circle', 'heart'], bubbles: [
      ['heart', { x: 230, y: 180 }], ['circle', { x: 480, y: 200 }], ['triangle', { x: 730, y: 170 }],
      ['square', { x: 990, y: 210 }], ['star', { x: 170, y: 440 }], ['circle', { x: 420, y: 440 }],
    ] },
  ] },
]

/** The target strip for levels 2–6, right-aligned above the bell and clear of Bông. */
export const strip = (count: number): Point[] =>
  Array.from({ length: count }, (_, i) => ({ x: 1120 - (count - 1 - i) * 84, y: 400 }))

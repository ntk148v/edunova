import type { Bits } from '../../content/habitats'

export interface Piece {
  /** Travel from the tap point, in scene units. */
  dx: number
  dy: number
  w: number
  h: number
  angle: number
  color: number
  round: boolean
}

const COUNT = 8
const COLORS: Record<Bits, number[]> = {
  straw: [0xe9b949, 0xf3d27a, 0xd49a2a],
  bubbles: [0xe8f7f6, 0xbfe6e8, 0xffffff],
  fluff: [0xf7c6c7, 0xfbe3b3, 0xd9e7f7],
  leaves: [0x7fb85a, 0xa6cf6b, 0x5e9b48],
}

export function scatter(kind: Bits, random: () => number = Math.random): Piece[] {
  return Array.from({ length: COUNT }, (_, i) => {
    // Fan out evenly across both sides, with a little jitter.
    const side = (i / (COUNT - 1)) * 2 - 1
    const dx = side * (50 + random() * 40)
    const color = COLORS[kind][i % COLORS[kind].length]!
    if (kind === 'straw') return { dx, dy: 30 + random() * 40, w: 8, h: 36, angle: side * 50, color, round: false }
    if (kind === 'leaves') return { dx, dy: 40 + random() * 40, w: 22, h: 12, angle: side * 35, color, round: false }
    if (kind === 'bubbles') {
      const size = 18 + random() * 16
      return { dx: dx * 0.6, dy: -(90 + random() * 60), w: size, h: size, angle: 0, color, round: true }
    }
    const size = 14 + random() * 10
    return { dx, dy: -(20 + random() * 40), w: size, h: size, angle: 0, color, round: true }
  })
}

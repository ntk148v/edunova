/** A move smaller than this share of the short screen side is jitter: the cursor stays put. */
export const JITTER = 0.008
/** At rest the cursor eases towards the hand with this time constant. */
export const SETTLE_MS = 100
/** From this speed, in short screen sides per second, the cursor sits on the hand with no lag. */
export const FAST = 1
/** A longer frame gap starts again at the hand instead of easing across it. */
export const SMOOTH_GAP_MS = 100

export interface Smooth {
  /** Feed one raw point in screen pixels. `size` is the short screen side. */
  sample(p: { x: number; y: number }, ms: number, size: number): { x: number; y: number }
  /** A discontinuity such as a loss, a pause or another aim source: the next point is taken as is. */
  reset(): void
}

/**
 * Time-based adaptive smoothing. The easing gets weaker as the gap to the hand
 * grows per millisecond, so a fast reach is followed at once and the lag stays
 * below `FAST` sides per second times the frame time.
 */
export function createSmooth(): Smooth {
  let prev: { x: number; y: number; ms: number } | null = null

  return {
    sample(p, ms, size) {
      if (!prev || ms - prev.ms > SMOOTH_GAP_MS) {
        prev = { x: p.x, y: p.y, ms }
        return { x: p.x, y: p.y }
      }
      const dt = Math.max(1, ms - prev.ms)
      const d = Math.hypot(p.x - prev.x, p.y - prev.y)
      prev.ms = ms
      if (d > JITTER * size) {
        const speed = d / size * 1000 / dt
        const tau = SETTLE_MS * Math.max(0, 1 - speed / FAST)
        const a = tau === 0 ? 1 : 1 - Math.exp(-dt / tau)
        prev.x += (p.x - prev.x) * a
        prev.y += (p.y - prev.y) * a
      }
      return { x: prev.x, y: prev.y }
    },
    reset() { prev = null },
  }
}

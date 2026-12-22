import { HOLD_MS } from '../input/dwell'

/** Timing of one processed camera frame. Holds no image or hand data. */
export interface FrameTiming {
  /** Hand landmark inference. */
  detectMs: number
  /** From frame capture (or presentation) to the end of input handling. */
  latencyMs: number | null
  /** Since the previous processed frame. */
  intervalMs: number | null
  /** Whether the browser reported the capture time for this frame. */
  captured: boolean
}

export interface Stats { p50: number; p95: number; max: number }

export interface ProbeSummary {
  frames: number
  detect: Stats | null
  latency: Stats | null
  interval: Stats | null
  /** Intentional dwell, reported apart from processing delay. */
  holdMs: number
  captured: boolean
}

export interface Probe {
  record(timing: FrameTiming): void
  summary(): ProbeSummary
}

function stats(values: number[]): Stats | null {
  if (!values.length) return null
  const sorted = [...values].sort((a, b) => a - b)
  const rank = (p: number) => Math.round(sorted[Math.ceil(p * sorted.length) - 1]!)
  return { p50: rank(0.5), p95: rank(0.95), max: Math.round(sorted.at(-1)!) }
}

/** Keeps the latest `size` timings in memory only, for an adult's technical check. */
export function createProbe(size = 300): Probe {
  const recent: FrameTiming[] = []
  let frames = 0
  return {
    record(timing) {
      frames++
      recent.push(timing)
      if (recent.length > size) recent.shift()
    },
    summary() {
      const pick = (key: 'detectMs' | 'latencyMs' | 'intervalMs') =>
        stats(recent.flatMap(t => t[key] ?? []))
      return {
        frames,
        detect: pick('detectMs'),
        latency: pick('latencyMs'),
        interval: pick('intervalMs'),
        holdMs: HOLD_MS,
        captured: recent.some(t => t.latencyMs !== null) && recent.every(t => t.latencyMs === null || t.captured),
      }
    },
  }
}

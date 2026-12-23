import type { Action } from '../runtime/contract'

/** Single hit-test sample produced by the webcam input layer. */
export interface Frame {
  ms: number
  hands: number
  target: string | null
  dropPoint?: readonly [number, number]
  kind: 'select' | 'grab' | 'drop'
}

/** Flips a normalized x so a self-view camera matches the scene on screen. */
export function mirror(x: number): number {
  return 1 - x
}

/** Intentional hold before a webcam selection fires. */
export const HOLD_MS = 650

/** Sample gap in milliseconds that is treated as a lost hand, not a held dwell. */
export const PAUSE_GAP_MS = 800

/** Dwell state machine: one hand lingers on a target to fire a single action. */
export interface Dwell {
  sample(frame: Frame): Action[]
  progress(): number
  resume(): void
  /** Brief loss: drop progress and restart timing on the next sample, but keep a fired slot latched. */
  freeze(): void
}

/**
 * Build a dwell tracker with a configurable hold time in milliseconds.
 *
 * Tracking begins the first time exactly one hand is seen; zero hands before
 * that do nothing. While tracking, a sample gap over 800 ms, zero hands or
 * more than one hand emits a single `{ kind: 'pause' }` action, after which
 * every sample is ignored until `resume()` completely resets the tracker.
 * One hand over no target just resets the timer. A hand held on a target
 * fires its action once after `holdMs`; switching targets or action kinds
 * before firing merely restarts the dwell. After firing the slot latches
 * and only an explicit leave — the hand seen over no target — rearms it,
 * because the action itself can change the hit-test result under a still
 * hand (grabbing a carrot turns the hit into a drop on the basket).
 */
export function createDwell(holdMs: number): Dwell {
  let tracking = false
  let paused = false
  let lastMs = 0
  let heldMs = 0
  let target: string | null = null
  let kind: Frame['kind'] | null = null
  // Anchor in the 1200×720 scene, so a slow sweep never counts as a hold.
  let anchor: Frame['dropPoint']
  let fired = false
  let progress = 0

  /** Clear the dwell slot; the caller decides about the paused flag. */
  function clear() {
    anchor = undefined
    tracking = false
    lastMs = 0
    heldMs = 0
    target = null
    kind = null
    fired = false
    progress = 0
  }

  /** Enter the paused state: one pause action, then silence until resume(). */
  function pause(): Action[] {
    clear()
    paused = true
    return [{ kind: 'pause' }]
  }

  return {
    sample(frame: Frame): Action[] {
      // Paused: ignore every sample until the caller calls resume().
      if (paused) return []

      // Exactly one hand begins tracking; zero or more hands stay idle.
      if (!tracking) {
        if (frame.hands !== 1) return []
        tracking = true
        anchor = frame.dropPoint
        lastMs = frame.ms
        target = frame.target
        kind = frame.kind
        return []
      }

      const delta = frame.ms - lastMs
      lastMs = frame.ms

      // Lost hand: silent gap, hand gone, or an ambiguous second hand.
      if (delta > PAUSE_GAP_MS || frame.hands === 0 || frame.hands > 1) {
        return pause()
      }

      // One hand over no target: leaving → reset the timer and rearm.
      if (frame.target === null) {
        anchor = undefined
        heldMs = 0
        progress = 0
        fired = false
        target = null
        return []
      }

      // Already fired on this hold: stay quiet until the slot rearms. Only
      // the null-target leave above rearms it — a hit-test change alone
      // (target or kind, often caused by the fired action itself) does not.
      if (fired) return []

      // Left, changed target, or changed kind → dwell restarts from here.
      // Switching targets before firing stays allowed for deliberate moves.
      const moved = anchor && frame.dropPoint &&
        Math.hypot(anchor[0] - frame.dropPoint[0], anchor[1] - frame.dropPoint[1]) > 48
      if (frame.target !== target || frame.kind !== kind || moved) {
        anchor = frame.dropPoint
        target = frame.target
        kind = frame.kind
        heldMs = 0
        progress = 0
        return []
      }

      heldMs += delta
      progress = Math.min(1, heldMs / holdMs)

      if (heldMs >= holdMs) {
        fired = true
        heldMs = 0
        progress = 0
        return [{ kind: frame.kind, target: frame.target }]
      }
      return []
    },
    progress: () => progress,
    freeze: () => {
      tracking = false
      anchor = undefined
      heldMs = 0
      progress = 0
    },
    resume: () => {
      paused = false
      clear()
    },
  }
}

import { STABLE_MS, STABLE_SAMPLES, type Pose } from './grip'

/** An open palm must rest on the same target this long, over this many frames, to arm it. */
export const ARM_MS = 250
export const ARM_SAMPLES = 3
/** While armed, uncertain frames last this long after the last open or silk frame. The hand is folding. */
export const FOLD_MS = 800

export interface SilkStep {
  /** The target that is armed after this frame, or null. */
  armed: string | null
  /** A target to shoot on this frame, at most once per arming. */
  fire: string | null
}

export interface Silk {
  /**
   * Feed one frame: the hand shape and the silk target under the palm center, or null.
   * An open palm steady on one target arms it. A stable silk pose on that target then fires once.
   * Another target, a fist, a point or a long uncertain run cancels. Firing disarms: the hand must open
   * and rest on a target again.
   */
  sample(pose: Pose | undefined, target: string | null, ms: number): SilkStep
  armed(): string | null
  /** Forget everything: a loss, a pause, a resize or a new scene. */
  reset(): void
}

export function createSilk(): Silk {
  let armed: string | null = null
  let arming: { target: string; since: number; count: number } | null = null
  let curl: { since: number; count: number } | null = null
  // Last frame with an open or silk hand while armed.
  let good = 0

  const cancel = () => {
    armed = null
    arming = null
    curl = null
  }

  return {
    sample(pose, target, ms) {
      if (armed !== null) {
        if (target === armed) {
          if (pose === 'silk') {
            good = ms
            curl = curl ? { ...curl, count: curl.count + 1 } : { since: ms, count: 1 }
            if (curl.count >= STABLE_SAMPLES && ms - curl.since >= STABLE_MS) {
              const fire = armed
              cancel()
              return { armed: null, fire }
            }
            return { armed, fire: null }
          }
          curl = null
          if (pose === 'open') {
            good = ms
            return { armed, fire: null }
          }
          // Folding passes through frames that are neither: wait, never fire on them.
          if ((pose === 'uncertain' || pose === undefined) && ms - good <= FOLD_MS) return { armed, fire: null }
        }
        cancel()
      }
      if (target === null || pose !== 'open') {
        arming = null
        return { armed: null, fire: null }
      }
      if (arming?.target !== target) arming = { target, since: ms, count: 0 }
      arming.count++
      if (arming.count >= ARM_SAMPLES && ms - arming.since >= ARM_MS) {
        armed = target
        arming = null
        curl = null
        good = ms
      }
      return { armed, fire: null }
    },
    armed: () => armed,
    reset: cancel,
  }
}

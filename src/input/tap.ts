/**
 * A pointing finger pops after this many frames and milliseconds on the same
 * target without interruption and within `STILL` of where the run began, so a
 * sweep beyond that distance restarts the timer. Very slow passes can still fire.
 */
export const POINT_SAMPLES = 2
export const POINT_MS = 120
/** Scene units the fingertip may drift during a run. More starts the run again from there. */
export const STILL = 30
/** Scene units the fingertip must travel from a pop before the same target can pop again. */
export const LEAVE = 120

export interface Tap {
  /**
   * Feed one frame: whether the index finger points, the poppable target under
   * the pointing fingertip, and the actual fingertip in scene units whatever
   * the hand shape and also outside the board, so a flicker of the aim never
   * counts as travel. Any other shape, a change of target or a drift past
   * `STILL` restarts the run.
   * Returns a target at most once per place: a bubble that grows back under a
   * still finger stays whole.
   */
  sample(pointing: boolean, target: string | null, at: readonly [number, number] | null, ms: number): string | null
  /** Brief loss: the finger must point steadily again, and the last pop stays latched. */
  interrupt(): void
  reset(): void
}

export function createTap(): Tap {
  let run: { target: string; since: number; count: number; from: readonly [number, number] | null } | null = null
  let latch: { target: string; at: readonly [number, number] } | null = null

  return {
    sample(pointing, target, at, ms) {
      // The fingertip may travel away in any hand shape. Pointing at another target rearms at once.
      if (latch && ((pointing && target && target !== latch.target) ||
        (at && Math.hypot(at[0] - latch.at[0], at[1] - latch.at[1]) > LEAVE))) latch = null
      if (!pointing || !target) {
        run = null
        return null
      }
      const drift = run?.from && at ? Math.hypot(at[0] - run.from[0], at[1] - run.from[1]) : 0
      if (run?.target !== target || drift > STILL) run = { target, since: ms, count: 0, from: at }
      else run.from ??= at
      run.count++
      if (run.count < POINT_SAMPLES || ms - run.since < POINT_MS) return null
      if (!at || latch) return null
      latch = { target, at }
      return target
    },
    interrupt() { run = null },
    reset() {
      run = null
      latch = null
    },
  }
}

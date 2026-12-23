import { describe, expect, it } from 'vitest'
import { createDwell, mirror, type Frame } from '../src/input/dwell'

/** Test fixture: a hand over the bell at the given time. */
function on(ms: number, hands: number): Frame {
  return { ms, hands, target: hands >= 1 ? 'bell' : null }
}

/** Test fixture: one hand visible but over no hit target. */
function off(ms: number): Frame {
  return { ms, hands: 1, target: null }
}

/** Test fixture: a hand over the next button, e.g. the hit that appears after a selection. */
function onNext(ms: number): Frame {
  return { ms, hands: 1, target: 'next' }
}

/** Test fixture: two hands spread over the canvas (pause case). */
function pair(ms: number): Frame {
  return { ms, hands: 2, target: null }
}

/** Test fixture: empty frame (no hands seen). */
function empty(ms: number): Frame {
  return { ms, hands: 0, target: null }
}

describe('mirror', () => {
  it('flips normalized x so a self-view feed matches the on-screen scene', () => {
    expect(mirror(0)).toBe(1)
    expect(mirror(0.25)).toBe(0.75)
    expect(mirror(0.5)).toBe(0.5)
    expect(mirror(1)).toBe(0)
  })
})

describe('createDwell', () => {
  it('rearms after the hand leaves the target so a second selection is possible', () => {
    const d = createDwell(600)
    expect(d.sample(on(0, 1))).toEqual([])
    expect(d.sample(on(599, 1))).toEqual([])
    expect(d.sample(on(600, 1))).toEqual([{ kind: 'select', target: 'bell' }])
    // Still on the same target after firing → no second selection.
    expect(d.sample(on(1300, 1))).toEqual([])
    // Hand drifts off every target and returns → rearmed, dwell restarts.
    expect(d.sample(off(1400))).toEqual([])
    expect(d.sample(on(1500, 1))).toEqual([])
    expect(d.sample(on(2100, 1))).toEqual([{ kind: 'select', target: 'bell' }])
  })

  it('stays latched after firing when the selection changes the hit under a still hand', () => {
    const d = createDwell(600)
    expect(d.sample(on(0, 1))).toEqual([])
    expect(d.sample(on(600, 1))).toEqual([{ kind: 'select', target: 'bell' }])
    // The selection itself moved the hit test: the same still hand now sits on
    // the next button. A target change alone must not rearm the slot.
    expect(d.sample(onNext(700))).toEqual([])
    expect(d.sample(onNext(1300))).toEqual([])
  })

  it('rearms only after the hand leaves every target, then selects deliberately', () => {
    const d = createDwell(600)
    expect(d.sample(on(0, 1))).toEqual([])
    expect(d.sample(on(600, 1))).toEqual([{ kind: 'select', target: 'bell' }])
    // Still latched over the next button right after the selection.
    expect(d.sample(onNext(700))).toEqual([])
    // Hand drifts off every target → explicit leave rearms the slot.
    expect(d.sample(off(800))).toEqual([])
    // Returning to the button starts a fresh dwell and selects it once.
    expect(d.sample(onNext(900))).toEqual([])
    expect(d.sample(onNext(1500))).toEqual([{ kind: 'select', target: 'next' }])
    // Holding on the button after firing stays quiet again.
    expect(d.sample(onNext(2200))).toEqual([])
  })

  it('still restarts the dwell when the hand switches targets before firing', () => {
    const d = createDwell(600)
    expect(d.sample(on(0, 1))).toEqual([])
    expect(d.sample(on(400, 1))).toEqual([])
    // Moving to a neighbouring target before firing just restarts the dwell.
    const other: Frame = { ms: 500, hands: 1, target: 'next' }
    expect(d.sample(other)).toEqual([])
    expect(d.progress()).toBe(0)
    expect(d.sample({ ...other, ms: 1099 })).toEqual([])
    expect(d.sample({ ...other, ms: 1100 })).toEqual([{ kind: 'select', target: 'next' }])
  })

  it('resets the dwell progress when the hand drifts off the target mid-hold', () => {
    const d = createDwell(600)
    expect(d.sample(on(0, 1))).toEqual([])
    expect(d.sample(on(400, 1))).toEqual([])
    // Hand briefly leaves → progress discards, dwell restarts on return.
    expect(d.sample(off(450))).toEqual([])
    expect(d.progress()).toBe(0)
    expect(d.sample(on(500, 1))).toEqual([])
    expect(d.sample(on(1099, 1))).toEqual([])
    expect(d.sample(on(1100, 1))).toEqual([{ kind: 'select', target: 'bell' }])
  })

  it('emits a pause when a second hand appears instead of holding', () => {
    const d = createDwell(600)
    expect(d.sample(on(0, 1))).toEqual([])
    // Second hand joins while tracking → exactly one pause, no selection.
    expect(d.sample(pair(100))).toEqual([{ kind: 'pause' }])
    // Two hands persist → every sample is ignored until the owner resumes.
    expect(d.sample(pair(2000))).toEqual([])
    // Resume resets completely; two hands alone never restart tracking.
    d.resume()
    expect(d.sample(pair(2100))).toEqual([])
    // A single hand begins tracking again and can fire after holdMs.
    expect(d.sample(on(2200, 1))).toEqual([])
    expect(d.sample(on(2800, 1))).toEqual([{ kind: 'select', target: 'bell' }])
  })

  it('pauses once when the tracked hand is lost and ignores all samples until resume', () => {
    const d = createDwell(600)
    expect(d.sample(on(0, 1))).toEqual([])
    expect(d.sample(on(400, 1))).toEqual([])
    // Hand vanishes mid-hold → one pause, not a selection.
    expect(d.sample(empty(450))).toEqual([{ kind: 'pause' }])
    // Even a valid single hand over a target is ignored while paused.
    expect(d.sample(on(900, 1))).toEqual([])
    expect(d.sample(on(4000, 1))).toEqual([])
    // Resume wipes all state: tracking restarts from the next single hand.
    d.resume()
    expect(d.sample(on(4100, 1))).toEqual([])
    expect(d.sample(on(4700, 1))).toEqual([{ kind: 'select', target: 'bell' }])
  })

  it('treats zero hands as idle and begins tracking on the first single hand', () => {
    const d = createDwell(600)
    expect(d.sample(empty(0))).toEqual([])
    expect(d.sample(empty(1500))).toEqual([])
    expect(d.sample(empty(9999))).toEqual([])
    // First single hand begins tracking; 10500 → 11100 is 600 ms of dwell.
    expect(d.sample(on(10500, 1))).toEqual([])
    expect(d.sample(on(11100, 1))).toEqual([{ kind: 'select', target: 'bell' }])
  })

  it('pauses when a sample gap exceeds 800 ms while tracking and resumes only on request', () => {
    const d = createDwell(600)
    expect(d.sample(on(0, 1))).toEqual([])
    expect(d.sample(on(400, 1))).toEqual([])
    // 1500 ms gap while still on target → one pause, no selection.
    expect(d.sample(on(1900, 1))).toEqual([{ kind: 'pause' }])
    // Ignored while paused.
    expect(d.sample(on(2499, 1))).toEqual([])
    // Owner calls resume() → complete reset; tracking restarts at this sample.
    d.resume()
    expect(d.sample(on(2499, 1))).toEqual([])
    // 3099 - 2499 = 600 ms of dwell → fires.
    expect(d.sample(on(3099, 1))).toEqual([{ kind: 'select', target: 'bell' }])
    // After firing, the same hand on the same target fires no second action.
    expect(d.sample(on(3699, 1))).toEqual([])
  })

  it('emits progress as a ratio of time held over the configured holdMs', () => {
    const d = createDwell(600)
    expect(d.progress()).toBe(0)
    d.sample(on(0, 1))
    expect(d.progress()).toBe(0)
    d.sample(on(300, 1))
    expect(d.progress()).toBeCloseTo(0.5, 5)
    d.sample(on(599, 1))
    expect(d.progress()).toBeCloseTo(599 / 600, 5)
    d.sample(on(600, 1))
    // The selection has fired and progress is discarded until the slot rearms.
    expect(d.progress()).toBe(0)
  })
})

describe('Dwell.freeze', () => {
  it('drops progress and credits no time across the missing samples', () => {
    const d = createDwell(600)
    d.sample(on(0, 1))
    d.sample(on(400, 1))
    expect(d.progress()).toBeGreaterThan(0.6)
    d.freeze()
    expect(d.progress()).toBe(0)
    // The hand comes back 300 ms later: the dwell starts again from zero.
    expect(d.sample(on(700, 1))).toEqual([])
    expect(d.sample(on(1000, 1))).toEqual([])
    expect(d.sample(on(1300, 1))).toEqual([{ kind: 'select', target: 'bell' }])
  })

  it('keeps a fired slot latched so a still hand does not fire twice', () => {
    const d = createDwell(600)
    d.sample(on(0, 1))
    expect(d.sample(on(600, 1))).toHaveLength(1)
    d.freeze()
    for (const ms of [900, 1200, 1500, 1800]) expect(d.sample(on(ms, 1))).toEqual([])
    d.sample(off(1900))
    d.sample(on(2000, 1))
    expect(d.sample(on(2600, 1))).toHaveLength(1)
  })
})

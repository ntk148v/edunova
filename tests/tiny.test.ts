import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { sceneY, waitForQuiet } from '../src/runtime/tiny'

describe('waitForQuiet', () => {
  beforeEach(() => { vi.useFakeTimers() })
  afterEach(() => { vi.useRealTimers() })
  it('goes on at once when nothing speaks', () => {
    const done = vi.fn()
    waitForQuiet(() => false, done)
    expect(done).toHaveBeenCalledTimes(1)
  })
  it('waits for the voice to end', () => {
    let talking = true
    const done = vi.fn()
    waitForQuiet(() => talking, done)
    vi.advanceTimersByTime(300); expect(done).not.toHaveBeenCalled()
    talking = false; vi.advanceTimersByTime(100)
    expect(done).toHaveBeenCalledTimes(1)
  })
  it('gives up after the limit when a voice hangs', () => {
    const done = vi.fn()
    waitForQuiet(() => true, done, 3000)
    vi.advanceTimersByTime(2999); expect(done).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1); expect(done).toHaveBeenCalledTimes(1)
    vi.advanceTimersByTime(5000); expect(done).toHaveBeenCalledTimes(1)
  })
  it('never calls back after cancel', () => {
    const done = vi.fn()
    const cancel = waitForQuiet(() => true, done)
    cancel(); vi.advanceTimersByTime(5000)
    expect(done).not.toHaveBeenCalled()
  })
})

it('maps app y to the tall scene', () => {
  expect(sceneY(360, false)).toBe(360)
  expect(sceneY(360, true)).toBe(750)
  expect(sceneY(720, true)).toBe(1500)
})

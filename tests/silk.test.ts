import { describe, expect, it } from 'vitest'
import type { Pose } from '../src/input/grip'
import { createSilk } from '../src/input/silk'

function rig() {
  const silk = createSilk()
  let ms = 0
  const fires: string[] = []
  const step = (pose: Pose | undefined, target: string | null = 'web') => {
    ms += 40
    const result = silk.sample(pose, target, ms)
    if (result.fire) fires.push(result.fire)
    return result
  }
  const repeat = (count: number, pose: Pose | undefined, target: string | null = 'web') => {
    let result = step(pose, target)
    for (let i = 1; i < count; i++) result = step(pose, target)
    return result
  }
  return { silk, step, repeat, fires, time: () => ms }
}

describe('createSilk', () => {
  it('arms only after a steady open palm of about 250 ms on one target', () => {
    const { step } = rig()
    for (let i = 0; i < 7; i++) expect(step('open').armed).toBe(null)
    expect(step('open').armed).toBe('web')
  })

  it('never arms or fires without a steady open palm, whatever the other shapes', () => {
    const { step, repeat, fires } = rig()
    for (const pose of ['closed', 'point', 'silk', 'uncertain', undefined] as const) repeat(12, pose)
    expect(fires).toEqual([])
    // An uncertain flicker restarts arming.
    repeat(6, 'open')
    step('uncertain')
    expect(repeat(6, 'open').armed).toBe(null)
  })

  it('fires once on a stable silk pose and never repeats while it stays', () => {
    const { repeat, fires, silk } = rig()
    repeat(10, 'open')
    expect(silk.armed()).toBe('web')
    expect(repeat(3, 'silk').fire).toBe(null)
    expect(repeat(1, 'silk')).toEqual({ armed: null, fire: 'web' })
    repeat(30, 'silk')
    expect(fires).toEqual(['web'])
    expect(silk.armed()).toBe(null)
  })

  it('needs 120 ms and 3 samples of silk, so a slow camera cannot fire on two frames', () => {
    const { silk, repeat, fires } = rig()
    repeat(10, 'open')
    let ms = 1000
    expect(silk.sample('silk', 'web', ms).fire).toBe(null)
    expect(silk.sample('silk', 'web', (ms += 50)).fire).toBe(null)
    expect(silk.sample('silk', 'web', (ms += 50)).fire).toBe(null)
    expect(silk.sample('silk', 'web', (ms += 50)).fire).toBe('web')
    expect(fires).toEqual([])
  })

  it('rearms only after the hand opens and rests again', () => {
    const { repeat, fires, silk } = rig()
    repeat(10, 'open')
    repeat(4, 'silk')
    repeat(10, 'silk')
    expect(fires).toEqual(['web'])
    expect(silk.armed()).toBe(null)
    repeat(4, 'open')
    expect(silk.armed()).toBe(null)
    repeat(6, 'open')
    expect(silk.armed()).toBe('web')
    repeat(4, 'silk')
    expect(fires).toEqual(['web', 'web'])
  })

  it('keeps the lock through a brief uncertain fold and never fires on it', () => {
    const { repeat, fires, silk } = rig()
    repeat(10, 'open')
    expect(repeat(14, 'uncertain').armed).toBe('web')
    expect(fires).toEqual([])
    // A flicker inside the silk run restarts only the silk count.
    repeat(3, 'silk')
    expect(repeat(1, 'uncertain').armed).toBe('web')
    expect(repeat(3, 'silk').fire).toBe(null)
    expect(repeat(1, 'silk').fire).toBe('web')
    expect(silk.armed()).toBe(null)
  })

  it('drops the lock when the fold lasts too long or ends as a fist or a point', () => {
    for (const pose of ['uncertain', 'closed', 'point'] as const) {
      const { repeat, silk, fires } = rig()
      repeat(10, 'open')
      repeat(22, pose)
      expect(silk.armed()).toBe(null)
      repeat(6, 'silk')
      expect(fires).toEqual([])
    }
  })

  it('cancels on a target change or no target, and needs a new rest on the new target', () => {
    const { repeat, step, silk, fires } = rig()
    repeat(10, 'open')
    expect(step('open', 'other').armed).toBe(null)
    repeat(4, 'silk', 'other')
    expect(fires).toEqual([])
    repeat(10, 'open')
    expect(step('silk', null).armed).toBe(null)
    expect(silk.armed()).toBe(null)
    repeat(6, 'silk')
    expect(fires).toEqual([])
    repeat(10, 'open', 'other')
    expect(silk.armed()).toBe('other')
    expect(repeat(4, 'silk', 'other').fire).toBe('other')
  })

  it('does not fire when the silk pose lands on another target than the armed one', () => {
    const { repeat, fires } = rig()
    repeat(10, 'open')
    repeat(6, 'silk', 'other')
    expect(fires).toEqual([])
  })

  it('forgets everything on reset', () => {
    const { repeat, silk, fires } = rig()
    repeat(10, 'open')
    silk.reset()
    expect(silk.armed()).toBe(null)
    repeat(6, 'silk')
    expect(fires).toEqual([])
    // Arming starts from nothing after a reset.
    expect(repeat(4, 'open').armed).toBe(null)
  })
})

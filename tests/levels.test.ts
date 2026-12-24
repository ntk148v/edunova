import { describe, expect, it } from 'vitest'
import { hasLevels, LEVELS, levelLabels, nextStep } from '../src/app/levels'
import type { PlayState } from '../src/runtime/contract'

const state = (change: Partial<PlayState>): PlayState => ({
  task: 'echo', skill: 'listening', status: '', hinted: false, interrupted: false, done: false, ...change,
})

describe('levels', () => {
  it('lists six short, distinct labels for each game', () => {
    for (const game of ['picnic', 'bubbles', 'house', 'bridge', 'music', 'silk', 'scale', 'frog', 'detective']) {
      expect(hasLevels(game)).toBe(true)
      expect(levelLabels[game]).toHaveLength(LEVELS)
      for (const label of levelLabels[game]!) expect(label.length).toBeGreaterThan(0)
      expect(new Set(levelLabels[game]).size).toBe(LEVELS)
    }
    expect(hasLevels('toString')).toBe(false)
  })

  it('starts level 1 from free play', () => {
    expect(nextStep(state({ task: 'free' }))).toEqual({ label: 'Thử thách', level: 1 })
  })

  it('moves on after a finished level, also after a hint, and never during a round', () => {
    expect(nextStep(state({ level: 2 }))).toBeNull()
    expect(nextStep(state({ level: 2, done: true }))).toEqual({ label: 'Màn tiếp', level: 3 })
    expect(nextStep(state({ level: 5, done: true, hinted: true }))).toEqual({ label: 'Màn tiếp', level: 6 })
  })

  it('plays the same level again after an interruption and at the last level', () => {
    expect(nextStep(state({ level: 3, done: true, interrupted: true }))).toEqual({ label: 'Chơi lại', level: 3 })
    expect(nextStep(state({ level: LEVELS, done: true }))).toEqual({ label: 'Chơi lại', level: LEVELS })
  })

  it('leaves a finished round without a level to the old buttons', () => {
    expect(nextStep(state({ done: true }))).toBeNull()
  })
})

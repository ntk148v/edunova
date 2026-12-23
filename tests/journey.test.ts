import { describe, expect, it } from 'vitest'
import { journey, shouldRecord, type Stop } from '../src/learning/journey'
import { openProgress } from '../src/learning/store'
import type { Result } from '../src/runtime/contract'

const stops: Stop[] = [
  { id: 'picnic', task: ['pair', 'spare', 'share'] },
  { id: 'bubbles', task: 'count' },
  { id: 'house', task: 'circle' },
  { id: 'bridge', task: 'pattern' },
  { id: 'music', task: 'echo' },
]

const result = (game: string, task: string, outcome: Result['outcome'] = 'independent'): Result =>
  ({ game, task, skill: 'x', outcome })

function memoryStorage(): Storage {
  const map = new Map<string, string>()
  return {
    get length() { return map.size },
    clear: () => map.clear(),
    getItem: key => map.get(key) ?? null,
    setItem: (key, value) => void map.set(key, value),
    removeItem: key => void map.delete(key),
    key: index => [...map.keys()][index] ?? null,
  }
}

describe('journey', () => {
  it('starts with no stars and a locked bonus', () => {
    expect(journey([], stops)).toEqual({ stars: [], bonus: false })
  })

  it('gives one star per toy challenge, alone or after a hint, in map order', () => {
    const earned = journey([result('music', 'echo', 'helped'), result('bubbles', 'count')], stops)
    expect(earned).toEqual({ stars: ['bubbles', 'music'], bonus: true })
  })

  it('gives the picnic one star for any finished pair, spare or share round', () => {
    for (const task of ['pair', 'spare', 'share']) {
      expect(journey([result('picnic', task, 'helped')], stops).stars).toEqual(['picnic'])
    }
    const all = journey([result('picnic', 'share'), result('picnic', 'pair'), result('bridge', 'pattern'), result('picnic', 'spare')], stops)
    expect(all).toEqual({ stars: ['picnic', 'bridge'], bonus: true })
  })

  it('never counts free play, unfinished rounds, the picnic demo or unknown games', () => {
    const earned = journey([
      result('bubbles', 'free'),
      result('house', 'circle', 'incomplete'),
      result('picnic', 'demo'),
      result('picnic', 'pair', 'incomplete'),
      result('kite', 'fly'),
      result('bridge', 'echo'),
    ], stops)
    expect(earned).toEqual({ stars: [], bonus: false })
  })

  it('never doubles a star for repeated results', () => {
    const earned = journey([result('bridge', 'pattern'), result('bridge', 'pattern', 'helped'), result('bridge', 'pattern')], stops)
    expect(earned.stars).toEqual(['bridge'])
  })

  it('keeps stars through a reload and drops them when progress is cleared', () => {
    const storage = memoryStorage()
    const first = openProgress(() => storage)
    first.put(result('house', 'circle', 'helped'))
    first.put(result('house', 'circle'))
    first.put(result('house', 'free'))
    const reopened = openProgress(() => storage)
    expect(journey(reopened.all(), stops)).toEqual({ stars: ['house'], bonus: true })
    expect(reopened.clear()).toBe(true)
    expect(journey(reopened.all(), stops)).toEqual({ stars: [], bonus: false })
    expect(journey(openProgress(() => storage).all(), stops).bonus).toBe(false)
  })

  it('keeps a finished result and its star when a replay is abandoned', () => {
    const progress = openProgress(memoryStorage)
    const put = (next: Result) => {
      if (shouldRecord(progress.latest(next.game, next.task), next)) progress.put(next)
    }
    put(result('picnic', 'pair', 'incomplete'))
    expect(progress.latest('picnic', 'pair')?.outcome).toBe('incomplete')
    put(result('picnic', 'pair', 'helped'))
    put(result('picnic', 'pair', 'incomplete'))
    expect(progress.latest('picnic', 'pair')?.outcome).toBe('helped')
    expect(journey(progress.all(), stops).stars).toEqual(['picnic'])
    put(result('picnic', 'pair'))
    expect(progress.latest('picnic', 'pair')?.outcome).toBe('independent')
  })
})

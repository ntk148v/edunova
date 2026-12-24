import { describe, expect, it } from 'vitest'
import { pickFriends } from '../src/games/sounds/friends'

const seq = (...values: number[]) => { let i = 0; return () => values[i++ % values.length]! }

describe('Chạm bạn kêu friends', () => {
  it('keeps every friend when a place has four or fewer', () => {
    expect(pickFriends(['dog', 'cat', 'rabbit'], Math.random)).toEqual(['dog', 'cat', 'rabbit'])
    expect(pickFriends(['a', 'b', 'c', 'd'], Math.random)).toEqual(['a', 'b', 'c', 'd'])
  })
  it('picks four different friends in list order when a place has more', () => {
    const farm = ['chicken', 'duck', 'cow', 'pig', 'buffalo', 'horse', 'goat']
    for (const r of [0, 0.3, 0.6, 0.99]) {
      const picked = pickFriends(farm, () => r)
      expect(picked).toHaveLength(4)
      expect(new Set(picked).size).toBe(4)
      expect([...picked].sort((x, y) => farm.indexOf(x) - farm.indexOf(y))).toEqual(picked)
    }
  })
  it('stays safe when an injected random source returns exactly 1', () => {
    const picked = pickFriends(['a', 'b', 'c', 'd', 'e', 'f'], () => 1)
    expect(picked).toHaveLength(4)
    expect(new Set(picked).size).toBe(4)
  })
  it('can show every friend over several rounds', () => {
    const farm = ['chicken', 'duck', 'cow', 'pig', 'buffalo', 'horse', 'goat']
    const seen = new Set<string>()
    const random = seq(0.05, 0.9, 0.4, 0.7, 0.2, 0.55, 0.85, 0.1, 0.35, 0.65)
    for (let round = 0; round < 6; round++) pickFriends(farm, random).forEach(id => seen.add(id))
    expect(seen.size).toBe(farm.length)
  })
})

import { describe, expect, it } from 'vitest'
import { clamp, FREE, levelAt, LEVELS, shoot, solve, start, won, type Level, type State } from '../src/games/silk/rules'

function play(level: Level, ids: string[]) {
  let state: State = start(level)
  for (const id of ids) {
    const shot = shoot(level, state, id)
    if (!('state' in shot)) throw new Error(`${id}: ${shot.kind}`)
    state = shot.state
  }
  return state
}

const solutions = [
  [['a'], ['b']],
  [['a']],
  [['a', 'k1']],
  [['a', 'b', 'c']],
  [['a', 'k1', 'd', 'k2'], ['d', 'k2', 'a', 'k1']],
  [['a', 'k1', 'b', 'c', 'k2'], ['b', 'c', 'k2', 'a', 'k1']],
]

describe('silk rules', () => {
  it('wins every level by each listed route', () => {
    expect(solutions).toHaveLength(LEVELS)
    solutions.forEach((routes, i) => {
      for (const route of routes) expect(won(levelAt(i + 1), play(levelAt(i + 1), route))).toBe(true)
    })
  })

  it('keeps targets apart and lanterns where free play expects them', () => {
    expect(FREE.targets.map(t => [t.x, t.y])).toEqual([[222, 306], [600, 188], [978, 306]])
    for (let n = 1; n <= LEVELS; n++) {
      const { targets } = levelAt(n)
      for (const a of targets) for (const b of targets) {
        if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(180)
      }
    }
  })

  it('costs no silk for a far target and allows one shot per target', () => {
    const level = levelAt(6)
    expect(shoot(level, start(level), 'k2')).toEqual({ kind: 'far' })
    expect(shoot(level, play(level, ['a']), 'a')).toEqual({ kind: 'closed' })
  })

  it('finds the dead ends that undo repairs', () => {
    expect(solve(levelAt(5), play(levelAt(5), ['a', 'd']))).toBeNull()
    expect(solve(levelAt(6), play(levelAt(6), ['d']))).toBeNull()
    expect(solve(levelAt(6), start(levelAt(6)))).toHaveLength(5)
  })

  it('keeps the level within 1..6', () => {
    expect([clamp(0), clamp(9), clamp(NaN)]).toEqual([1, 6, 1])
  })
})

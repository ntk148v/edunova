import { describe, expect, it } from 'vitest'
import { clamp, FREE, paw, RANGE, TRIO, levelAt, LEVELS, shoot, solve, start, won, type Level, type State } from '../src/games/silk/rules'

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
    expect(FREE.targets.map(t => [t.x, t.y])).toEqual([[260, 306], [600, 188], [940, 306]])
    for (let n = 1; n <= LEVELS; n++) {
      const { targets } = levelAt(n)
      for (const a of targets) for (const b of targets) {
        if (a !== b) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(180)
      }
    }
  })

  it('uses the shooting hand for every distance check, including dead ends', () => {
    for (const level of [FREE, ...solutions.map((_, i) => levelAt(i + 1)), TRIO]) {
      function visit(state: State) {
        if (won(level, state) || state.silk === 0) return
        const perch = level.perches[state.at]!
        const hand = paw(perch)
        let closestMiss = Infinity
        let longestHit = 0
        for (const target of level.targets) {
          if (state.used.includes(target.id)) continue
          const shot = shoot(level, state, target.id)
          if (target.key && !state.used.includes(target.key)) {
            expect(shot.kind).toBe('locked')
            continue
          }
          const d = Math.hypot(hand.x - target.x, hand.y - target.y)
          const fromHero = Math.hypot(perch.x - target.x, perch.y - 90 - target.y)
          // Leave a visible margin on both sides of the painted reach circle.
          if ('state' in shot) {
            expect(d).toBeLessThan(RANGE - 15)
            if (shot.kind === 'swing') {
              const landing = paw(level.perches[shot.state.at]!)
              expect(Math.hypot(landing.x - target.x, landing.y - target.y)).toBeLessThanOrEqual(RANGE)
            }
            longestHit = Math.max(longestHit, fromHero)
            visit(shot.state)
          } else {
            expect(shot.kind).toBe('far')
            expect(d).toBeGreaterThan(RANGE + 15)
            closestMiss = Math.min(closestMiss, fromHero)
          }
        }
        expect(longestHit).toBeLessThan(closestMiss)
      }
      visit(start(level))
    }
  })

  it('treats the boundary itself as reachable and ignores the target name', () => {
    const original = levelAt(3)
    const hand = paw(original.perches.start!)
    const targets = [RANGE, RANGE + 1].map((d, i) => ({
      id: String(i), kind: 'basket' as const, x: hand.x + d, y: hand.y,
    }))
    const board = { ...original, targets }
    expect(shoot(board, start(board), '0').kind).toBe('pull')
    expect(shoot(board, start(board), '1').kind).toBe('far')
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

describe('Cứu ba bạn', () => {
  it('has just two winning paths and both cost all six threads', () => {
    function paths(state: State): string[] {
      if (won(TRIO, state)) return [state.used.join(' ')]
      return TRIO.targets.flatMap(({ id }) => {
        const step = shoot(TRIO, state, id)
        return 'state' in step ? paths(step.state) : []
      })
    }
    expect(paths(start(TRIO)).sort()).toEqual(['a k1 c k3 b k2', 'b k2 a k1 c k3'])
    expect(solve(TRIO, { ...start(TRIO), silk: 5 })).toBeNull()
    expect(LEVELS).toBe(6)
  })

  it('opens C only with basket one and re-locks it when the pull is undone', () => {
    const a = play(TRIO, ['a'])
    expect(shoot(TRIO, a, 'c')).toEqual({ kind: 'locked' })
    expect(shoot(TRIO, a, 'k3')).toEqual({ kind: 'far' })
    expect(shoot(TRIO, a, 'a')).toEqual({ kind: 'closed' })
    const withKey = play(TRIO, ['a', 'k1'])
    expect(shoot(TRIO, withKey, 'c').kind).toBe('swing')
    expect(shoot(TRIO, a, 'c').kind).toBe('locked')
    expect(a.silk).toBe(5)
    expect(withKey.silk).toBe(4)
  })

  it('detects a dead end even when a basket can still be pulled', () => {
    const stuck = play(TRIO, ['a', 'b'])
    expect(solve(TRIO, stuck)).toBeNull()
    expect(shoot(TRIO, stuck, 'k2').kind).toBe('pull')
    expect(solve(TRIO, play(TRIO, ['a']))).toHaveLength(5)
  })
})

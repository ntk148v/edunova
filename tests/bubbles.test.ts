import { describe, expect, it } from 'vitest'
import { levels, strip, type Point } from '../src/games/bubbles/levels'
import { checkCount, complete, follows, pop } from '../src/games/bubbles/rules'

describe('bubbles pop', () => {
  it('records each valid bubble once', () => {
    const one = pop(pop(new Set<number>(), 1), 1)
    expect(one.size).toBe(1)
    expect([...one]).toEqual([1])
  })

  it('does not mutate the set passed to pop', () => {
    const ids = new Set<number>([1])
    const snapshot = [...ids]
    const next = pop(ids, 2)
    expect(next).not.toBe(ids)
    expect([...ids]).toEqual(snapshot)
    expect([...next]).toEqual([1, 2])
  })

  it('ignores invalid ids: out of range, non-integer, NaN, Infinity', () => {
    const ids = new Set<number>([1])
    expect(pop(ids, 0)).toBe(ids)
    expect(pop(ids, -1)).toBe(ids)
    expect(pop(ids, 5)).toBe(ids)
    expect(pop(ids, 1.5)).toBe(ids)
    expect(pop(ids, Number.NaN)).toBe(ids)
    expect(pop(ids, Number.POSITIVE_INFINITY)).toBe(ids)
    expect(ids.size).toBe(1)
    expect([...ids]).toEqual([1])
  })

  it('accepts every bubble id from 1 to 4', () => {
    let ids: ReadonlySet<number> = new Set<number>()
    for (const id of [1, 2, 3, 4]) {
      ids = pop(ids, id)
    }
    expect(ids.size).toBe(4)
    expect([...ids].sort()).toEqual([1, 2, 3, 4])
  })
})

describe('bubbles checkCount', () => {
  it('rings only when exactly two distinct bubbles were popped', () => {
    const one = pop(pop(new Set<number>(), 1), 1)
    expect(one.size).toBe(1)
    expect(checkCount(pop(one, 2))).toBe(true)
    expect(checkCount(pop(pop(one, 2), 3))).toBe(false)
  })

  it('is false before any pop, after one pop, and on duplicate-only pops', () => {
    expect(checkCount(new Set<number>())).toBe(false)
    expect(checkCount(pop(new Set<number>(), 4))).toBe(false)
    expect(checkCount(pop(pop(new Set<number>(), 4), 4))).toBe(false)
  })

  it('is false when more than two bubbles were popped', () => {
    let ids: ReadonlySet<number> = new Set<number>()
    for (const id of [1, 2, 3, 4]) {
      ids = pop(ids, id)
    }
    expect(ids.size).toBe(4)
    expect(checkCount(ids)).toBe(false)
  })

  it('counts only valid pops', () => {
    expect(checkCount(new Set<number>([1, 9]))).toBe(false)
    expect(checkCount(new Set<number>([1, 2, 9]))).toBe(true)
    expect(checkCount(new Set<number>([1.5, 2]))).toBe(false)
  })
})

describe('bubbles counting on later levels', () => {
  it('accepts ids up to the bubbles on screen and counts to the level target', () => {
    let ids: ReadonlySet<number> = new Set<number>()
    for (const id of [5, 6, 7]) ids = pop(ids, id, 6)
    expect([...ids]).toEqual([5, 6])
    expect(checkCount(new Set([1, 2, 3]), 3, 4)).toBe(true)
    expect(checkCount(new Set([1, 2]), 3, 4)).toBe(false)
    expect(checkCount(new Set([1, 2, 3, 4]), 3, 4)).toBe(false)
    expect(checkCount(new Set([1, 3, 5, 6]), 4, 6)).toBe(true)
  })
})

describe('bubbles pattern order', () => {
  const pattern = ['star', 'heart', 'star'] as const
  it('accepts only the next symbol, including a repeated one', () => {
    expect(follows(pattern, 0, 'star')).toBe(true)
    expect(follows(pattern, 0, 'heart')).toBe(false)
    expect(follows(pattern, 1, 'heart')).toBe(true)
    expect(follows(pattern, 2, 'star')).toBe(true)
    expect(follows(pattern, 0, undefined)).toBe(false)
  })
  it('takes nothing more once the pattern is complete, and the bell needs it complete', () => {
    expect(follows(pattern, 3, 'star')).toBe(false)
    expect(complete(pattern, 2)).toBe(false)
    expect(complete(pattern, 3)).toBe(true)
  })
})

describe('bubbles levels', () => {
  const W = 1200
  const H = 720
  /** Tap radius plus the float (7 px sideways, 14 px up). */
  const reach = (r: number) => r * 1.08 + 14
  const boxes: [string, number, number, number, number][] = [
    ['bell', 954, 477, 1146, 703], ['strip', 830, 362, 1160, 438],
    ['Bông and jar', 670, 440, 940, 660], ['buttons', 410, 600, 790, 720],
  ]
  const clear = (at: Point, r: number, [x0, y0, x1, y1]: number[]) => {
    const dx = Math.max(x0! - at.x, 0, at.x - x1!)
    const dy = Math.max(y0! - at.y, 0, at.y - y1!)
    return Math.hypot(dx, dy) > reach(r)
  }
  const points = (level: number, variant: number): Point[] => {
    const spec = levels[level - 1]!
    return spec.kind === 'count' ? spec.layouts[variant]! : spec.layouts[variant]!.bubbles.map(([, at]) => at)
  }

  it('has six levels: count 2, 3, 4, then patterns of 2, 3, 4 among distractors', () => {
    expect(levels).toHaveLength(6)
    expect(levels.map(l => l.kind === 'count' ? l.target : l.layouts[0]!.pattern.length)).toEqual([2, 3, 4, 2, 3, 4])
    expect(levels.map(l => l.kind)).toEqual(['count', 'count', 'count', 'order', 'order', 'order'])
    expect(levels.map(l => l.prompt)).toEqual(['bubbles.count', 'bubbles.three', 'bubbles.four',
      'bubbles.order', 'bubbles.order', 'bubbles.order'])
    for (const [i, level] of levels.entries()) {
      for (const [v] of level.layouts.entries()) {
        const count = points(i + 1, v).length
        const goal = level.kind === 'count' ? level.target : level.layouts[v]!.pattern.length
        expect(count, `level ${i + 1}`).toBeGreaterThan(goal)
      }
    }
  })

  it('keeps level 1 exactly as the first challenge', () => {
    expect(levels[0]).toMatchObject({ kind: 'count', target: 2, radius: 95, layouts: [
      [{ x: 270, y: 320 }, { x: 600, y: 260 }, { x: 930, y: 320 }],
      [{ x: 220, y: 330 }, { x: 480, y: 230 }, { x: 740, y: 320 }, { x: 990, y: 240 }],
    ] })
  })

  it('gives every level two different layouts for replays', () => {
    for (const [i, level] of levels.entries()) {
      expect(level.layouts.length, `level ${i + 1}`).toBe(2)
      expect(JSON.stringify(points(i + 1, 0))).not.toBe(JSON.stringify(points(i + 1, 1)))
    }
  })

  it('puts every pattern symbol on enough bubbles, never in left-to-right order, with a repeat on level 6', () => {
    for (const level of levels) {
      if (level.kind !== 'order') continue
      for (const { pattern, bubbles } of level.layouts) {
        for (const mark of new Set(pattern)) {
          expect(bubbles.filter(([m]) => m === mark).length).toBe(pattern.filter(m => m === mark).length)
        }
        expect(bubbles.some(([m]) => !pattern.includes(m))).toBe(true)
        const reading = [...bubbles].sort((a, b) => a[1].x - b[1].x).map(([m]) => m).filter(m => pattern.includes(m))
        expect(reading).not.toEqual(pattern)
      }
    }
    for (const { pattern } of (levels[5] as Extract<typeof levels[number], { kind: 'order' }>).layouts) {
      expect(new Set(pattern).size).toBeLessThan(pattern.length)
    }
  })

  it('keeps bubbles on the board, apart, and clear of the bell, strip, Bông and the buttons', () => {
    for (const [i, level] of levels.entries()) {
      for (const [v] of level.layouts.entries()) {
        const all = points(i + 1, v)
        const r = level.radius
        for (const [k, at] of all.entries()) {
          const name = `level ${i + 1}.${v} bubble ${k + 1}`
          expect(at.x - reach(r), name).toBeGreaterThanOrEqual(0)
          expect(at.x + reach(r), name).toBeLessThanOrEqual(W)
          expect(at.y - reach(r), name).toBeGreaterThanOrEqual(0)
          expect(at.y + reach(r), name).toBeLessThanOrEqual(H)
          for (const other of all.slice(k + 1)) expect(Math.hypot(at.x - other.x, at.y - other.y), name).toBeGreaterThan(2 * r + 30)
          // Level 1 is the first challenge as it was; it has its own two goal slots.
          if (i === 0) continue
          for (const [zone, ...box] of boxes) expect(clear(at, r, box), `${name} / ${zone}`).toBe(true)
        }
      }
    }
  })

  it('draws the strip right-aligned above the bell, with room for an overflow slot', () => {
    expect(strip(2)).toEqual([{ x: 1036, y: 400 }, { x: 1120, y: 400 }])
    expect(strip(4).map(p => p.x)).toEqual([868, 952, 1036, 1120])
    expect(strip(4)[0]!.x - 84 - 34).toBeGreaterThan(0)
  })
})

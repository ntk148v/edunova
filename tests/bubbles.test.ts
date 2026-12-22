import { describe, expect, it } from 'vitest'
import { checkCount, pop } from '../src/games/bubbles/rules'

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

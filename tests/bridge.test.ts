import { describe, expect, it } from 'vitest'
import { CAP, complete, kinds, names, nextLevel, place, puzzle, SLOTS, type Kind } from '../src/games/bridge/rules'

describe('bridge puzzle', () => {
  it('starts with one blank and two clear choices', () => {
    expect(puzzle(0, 0)).toEqual({
      row: ['circle', 'square', 'circle', 'square', 'circle', 'square'],
      blanks: [5],
      tray: ['square', 'circle'],
    })
  })

  it('grows from AB to AAB and ABC with more blanks, up to the cap', () => {
    expect(puzzle(1, 0).blanks).toEqual([4, 5])
    expect(puzzle(1, 0).tray).toEqual(['circle', 'square', 'triangle'])
    expect(puzzle(2, 0).row).toEqual(['circle', 'circle', 'square', 'circle', 'circle', 'square'])
    expect(puzzle(3, 0).row).toEqual(['circle', 'square', 'triangle', 'circle', 'square', 'triangle'])
    expect(puzzle(3, 0).blanks).toEqual([3, 4, 5])
    expect(puzzle(3, 0).tray).toContain('star')
    expect(puzzle(CAP + 5, 0)).toEqual(puzzle(CAP, 0))
    expect(puzzle(-2, 0)).toEqual(puzzle(0, 0))
  })

  it('always offers each needed piece plus exactly one distractor, in a changing order', () => {
    for (let level = 0; level <= CAP; level += 1) {
      for (let round = 0; round < 8; round += 1) {
        const p = puzzle(level, round)
        expect(p.row).toHaveLength(SLOTS)
        expect(p.tray).toHaveLength(p.blanks.length + 1)
        const left = [...p.tray]
        for (const i of p.blanks) left.splice(left.indexOf(p.row[i]!), 1)
        expect(left).toHaveLength(1)
      }
    }
    expect(puzzle(0, 1).tray).toEqual(['square', 'triangle'])
    expect(puzzle(1, 2).tray).toEqual(['circle', 'triangle', 'star'])
  })

  it('gives every piece its own shape name', () => {
    expect(new Set(kinds.map(k => names[k])).size).toBe(kinds.length)
  })
})

describe('bridge placement', () => {
  const p = puzzle(1, 0)
  const empty = (): (Kind | null)[] => Array<null>(SLOTS).fill(null)

  it('fits only the expected piece in an open blank', () => {
    expect(place(p, empty(), 4, 'circle')).toBe('fit')
    expect(place(p, empty(), 4, 'square')).toBe('miss')
    expect(place(p, empty(), 5, 'triangle')).toBe('miss')
  })

  it('keeps example planks and filled blanks closed', () => {
    expect(place(p, empty(), 0, 'circle')).toBe('closed')
    const filled = empty()
    filled[4] = 'circle'
    expect(place(p, filled, 4, 'circle')).toBe('closed')
  })

  it('completes only when every blank holds its piece', () => {
    const filled = empty()
    expect(complete(p, filled)).toBe(false)
    filled[4] = 'circle'
    expect(complete(p, filled)).toBe(false)
    filled[5] = 'square'
    expect(complete(p, filled)).toBe(true)
  })
})

describe('bridge adaptive level', () => {
  it('steps up after independent success, up to the cap', () => {
    let level = 0
    for (let i = 0; i < 10; i += 1) level = nextLevel(level, { hinted: false, interrupted: false })
    expect(level).toBe(CAP)
    expect(nextLevel(0, { hinted: false, interrupted: false })).toBe(1)
  })

  it('eases back after a helped round, never below the start', () => {
    expect(nextLevel(2, { hinted: true, interrupted: false })).toBe(1)
    expect(nextLevel(0, { hinted: true, interrupted: false })).toBe(0)
  })

  it('keeps the level after an interrupted round', () => {
    expect(nextLevel(1, { hinted: false, interrupted: true })).toBe(1)
    expect(nextLevel(2, { hinted: true, interrupted: true })).toBe(2)
  })
})

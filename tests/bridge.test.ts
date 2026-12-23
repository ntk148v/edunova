import { describe, expect, it } from 'vitest'
import { clamp, complete, cueFor, kinds, LEVELS, names, place, puzzle, SLOTS, type Kind, type Puzzle } from '../src/games/bridge/rules'

const levels = Array.from({ length: LEVELS }, (_, i) => i + 1)
const rounds = Array.from({ length: 12 }, (_, i) => i)

/** The visible plank that decides a blank: same place in another unit, or the mirror partner. */
function twins(p: Puzzle, unit: number, i: number) {
  const shown = (j: number) => !p.blanks.includes(j)
  if (p.mode === 'mirror') return [SLOTS - 1 - i].filter(shown)
  return Array.from({ length: SLOTS }, (_, j) => j).filter(j => j !== i && (j - i) % unit === 0 && shown(j))
}

describe('bridge levels', () => {
  it('keeps the first challenge: AB with the last plank missing and two clear choices', () => {
    expect(puzzle(1, 0)).toEqual({
      mode: 'repeat',
      row: ['circle', 'square', 'circle', 'square', 'circle', 'square'],
      blanks: [5],
      tray: ['square', 'circle'],
    })
  })

  it('builds six distinct steps: AB, AB with two blanks, AAB, ABC, repair inside, then a mirror', () => {
    expect(puzzle(2, 0)).toMatchObject({ mode: 'repeat', blanks: [4, 5], tray: ['circle', 'square', 'triangle'] })
    expect(puzzle(3, 0).row).toEqual(['circle', 'circle', 'square', 'circle', 'circle', 'square'])
    expect(puzzle(3, 0).blanks).toEqual([4, 5])
    expect(puzzle(4, 0).row).toEqual(['circle', 'square', 'triangle', 'circle', 'square', 'triangle'])
    expect(puzzle(4, 0).tray).toEqual(['square', 'triangle', 'circle', 'star'])
    expect(puzzle(5, 0)).toMatchObject({ mode: 'repair', blanks: [1, 3] })
    expect(puzzle(5, 0).tray).toEqual(['square', 'circle', 'triangle', 'star'])
    expect(puzzle(6, 0)).toEqual({
      mode: 'mirror',
      row: ['circle', 'square', 'triangle', 'triangle', 'square', 'circle'],
      blanks: [3, 4, 5],
      tray: ['triangle', 'square', 'circle', 'star'],
    })
  })

  it('asks for more each level: more blanks or more pieces on the mat, never fewer', () => {
    for (const round of rounds) {
      for (const level of levels.slice(1)) {
        const [before, now] = [puzzle(level - 1, round), puzzle(level, round)]
        expect(now.blanks.length).toBeGreaterThanOrEqual(before.blanks.length)
        expect(now.tray.length).toBeGreaterThanOrEqual(before.tray.length)
      }
    }
    // Levels 5 and 6 add a new idea rather than more pieces: holes inside, then a mirror.
    expect(puzzle(5, 0).blanks.some(i => i < SLOTS - 2)).toBe(true)
    expect(puzzle(6, 0).mode).toBe('mirror')
  })

  it('decides every blank by a visible twin, so no answer is ambiguous', () => {
    const units = [2, 2, 3, 3, 3, 3]
    for (const level of levels) {
      for (const round of rounds) {
        const p = puzzle(level, round)
        for (const i of p.blanks) {
          const seen = twins(p, units[level - 1]!, i)
          expect(seen.length, `level ${level} round ${round} slot ${i}`).toBeGreaterThan(0)
          for (const j of seen) expect(p.row[j]).toBe(p.row[i])
        }
      }
    }
  })

  it('keeps repair holes inside the bridge and the mirror a true reflection that differs from repeating', () => {
    for (const round of rounds) {
      const repair = puzzle(5, round)
      expect(repair.blanks.every(i => i > 0 && i < SLOTS - 1)).toBe(true)
      const mirror = puzzle(6, round)
      expect(mirror.row).toEqual([...mirror.row].reverse())
      expect(new Set(mirror.row.slice(0, 3)).size).toBe(3)
      expect(mirror.row.slice(3)).not.toEqual(mirror.row.slice(0, 3))
    }
  })

  it('offers each needed piece once plus wrong ones, all on the mat', () => {
    for (const level of levels) {
      for (const round of rounds) {
        const p = puzzle(level, round)
        expect(p.row).toHaveLength(SLOTS)
        const left = [...p.tray]
        for (const i of p.blanks) {
          expect(left).toContain(p.row[i])
          left.splice(left.indexOf(p.row[i]!), 1)
        }
        expect(left.length).toBeGreaterThanOrEqual(1)
        expect(p.tray.length).toBeLessThanOrEqual(4)
      }
    }
  })

  it('changes the pieces, their order and the repair holes on replay', () => {
    for (const level of levels) {
      const seen = new Set(rounds.map(round => JSON.stringify(puzzle(level, round))))
      expect(seen.size, `level ${level}`).toBeGreaterThan(3)
    }
    expect(new Set(rounds.map(round => puzzle(5, round).blanks.join()))).toEqual(new Set(['1,3', '2,4', '2,3']))
    expect(puzzle(1, 1).tray).toEqual(['square', 'triangle'])
  })

  it('keeps requested levels within 1..6 and names the cue for each', () => {
    expect(clamp(0)).toBe(1)
    expect(clamp(9)).toBe(6)
    expect(clamp(Number.NaN)).toBe(1)
    expect(puzzle(9, 0)).toEqual(puzzle(6, 0))
    expect(levels.map(cueFor)).toEqual([
      'bridge.pattern', 'bridge.pattern', 'bridge.pattern', 'bridge.pattern', 'bridge.repair', 'bridge.mirror',
    ])
  })

  it('gives every piece its own shape name', () => {
    expect(new Set(kinds.map(k => names[k])).size).toBe(kinds.length)
  })
})

describe('bridge placement', () => {
  const empty = (): (Kind | null)[] => Array<null>(SLOTS).fill(null)

  it('fits only the expected piece in an open blank', () => {
    const p = puzzle(2, 0)
    expect(place(p, empty(), 4, 'circle')).toBe('fit')
    expect(place(p, empty(), 4, 'square')).toBe('miss')
    expect(place(p, empty(), 5, 'triangle')).toBe('miss')
  })

  it('fits holes inside the bridge in any order', () => {
    const p = puzzle(5, 0)
    const filled = empty()
    expect(place(p, filled, 3, 'circle')).toBe('fit')
    filled[3] = 'circle'
    expect(place(p, filled, 1, 'triangle')).toBe('miss')
    expect(place(p, filled, 1, 'square')).toBe('fit')
    filled[1] = 'square'
    expect(complete(p, filled)).toBe(true)
  })

  it('takes the mirror answer, not the repeated one', () => {
    const p = puzzle(6, 0)
    expect(place(p, empty(), 3, 'circle')).toBe('miss')
    expect(place(p, empty(), 3, 'triangle')).toBe('fit')
  })

  it('keeps example planks and filled blanks closed', () => {
    const p = puzzle(2, 0)
    expect(place(p, empty(), 0, 'circle')).toBe('closed')
    const filled = empty()
    filled[4] = 'circle'
    expect(place(p, filled, 4, 'circle')).toBe('closed')
  })

  it('completes only when every blank holds its piece', () => {
    const p = puzzle(2, 0)
    const filled = empty()
    expect(complete(p, filled)).toBe(false)
    filled[4] = 'circle'
    expect(complete(p, filled)).toBe(false)
    filled[5] = 'square'
    expect(complete(p, filled)).toBe(true)
  })
})

import { describe, expect, it } from 'vitest'
import { move, ring, spot, start } from '../src/games/picnic/rules'
import type { Board } from '../src/games/picnic/rules'
import { levels, roundConfig, rounds } from '../src/games/picnic/rounds'
import type { Round } from '../src/games/picnic/rounds'

const allRounds: Round[] = ['demo', 'pair', 'spare', 'share']

describe('picnic rounds', () => {
  it('declares plates, carrots and per-plate need for four rounds', () => {
    expect([rounds.demo.plates, rounds.demo.carrots, rounds.demo.perPlate]).toEqual([1, 1, 1])
    expect([rounds.pair.plates, rounds.pair.carrots, rounds.pair.perPlate]).toEqual([2, 2, 1])
    expect([rounds.spare.plates, rounds.spare.carrots, rounds.spare.perPlate]).toEqual([3, 4, 1])
    expect([rounds.share.plates, rounds.share.carrots, rounds.share.perPlate]).toEqual([2, 4, 2])
  })

  it('sits the three spare friends in different spots than other rounds', () => {
    expect(rounds.spare.seats).toHaveLength(3)
    expect(rounds.spare.seats).not.toEqual(rounds.pair.seats)
    expect(rounds.spare.seats).not.toEqual(rounds.share.seats)
    for (const seat of rounds.spare.seats) {
      expect(seat.x).toBeGreaterThanOrEqual(0)
      expect(seat.x).toBeLessThanOrEqual(1)
      expect(seat.y).toBeGreaterThanOrEqual(0)
      expect(seat.y).toBeLessThanOrEqual(1)
    }
  })

  it('starts every round with all carrots in the basket', () => {
    for (const round of allRounds) {
      const b = start(round)
      expect(b.round).toBe(round)
      expect(b.positions).toHaveLength(roundConfig(round).carrots)
      expect(b.positions.every((p) => p === 0)).toBe(true)
    }
  })

  it('ring checks distribution only on request', () => {
    const b = move(move(start('pair'), 0, 1), 1, 1)
    expect(ring(b)).toBe('retry')
    expect(ring(move(b, 1, 2))).toBe('done')
    expect(ring({ round: 'spare', positions: [3, 1, 2, 0] })).toBe('done')
    expect(ring({ round: 'spare', positions: [3, 1, 2, 1] })).toBe('retry')
    expect(ring({ round: 'share', positions: [1, 2, 2, 1] })).toBe('done')
    expect(ring(move(start('demo'), 0, 1))).toBe('done')
  })

  it('accepts any placing order, including reversed carrot ids', () => {
    // share đạt [1,2,2,1] khi bé cầm các củ theo id từ lớn về nhỏ.
    let b: Board = start('share')
    for (const carrot of [3, 2, 1, 0]) {
      b = move(b, carrot, carrot === 3 || carrot === 0 ? 1 : 2)
    }
    expect(b.positions).toEqual([1, 2, 2, 1])
    expect(ring(b)).toBe('done')

    // spare đạt [3,1,2,0] theo thứ tự đảo ngược: củ 3 về giỏ, củ 2, 1, 0 lần lượt vào đĩa.
    let s: Board = start('spare')
    for (const carrot of [3, 2, 1, 0]) {
      s = move(s, carrot, carrot === 3 ? 0 : carrot === 0 ? 3 : carrot)
    }
    expect(s.positions).toEqual([3, 1, 2, 0])
    expect(ring(s)).toBe('done')
  })

  it('lets the child return a carrot to the basket', () => {
    const b = move(start('pair'), 0, 1)
    expect(b.positions).toEqual([1, 0])
    const returned = move(b, 0, 0)
    expect(returned.positions).toEqual([0, 0])
    expect(ring(returned)).toBe('retry')
  })

  it('keeps the board unchanged on unknown carrot or target', () => {
    const b = start('pair')
    expect(move(b, 2, 1)).toBe(b) // không có củ id 2
    expect(move(b, -1, 1)).toBe(b)
    expect(move(b, 0, 3)).toBe(b) // chỉ có đĩa 1–2
    expect(move(b, 0, -1)).toBe(b)
    expect(move(b, 0.5, 1)).toBe(b)
    expect(b.positions).toEqual([0, 0])
  })

  it('allows over-placing a plate and only the bell judges it', () => {
    const b = move(start('spare'), 0, 1)
    const over = move(b, 1, 1)
    expect(over.positions).toEqual([1, 1, 0, 0]) // di chuyển dư vẫn được chấp nhận
    expect(ring(over)).toBe('retry')
  })

  it('does not mutate the board passed to move', () => {
    const b = start('spare')
    const snapshot = [...b.positions]
    const next = move(b, 0, 2)
    expect(next).not.toBe(b)
    expect(next.positions).toEqual([2, 0, 0, 0])
    expect(b.positions).toEqual(snapshot)
  })

  it('finishes all four rounds and leaves exactly one carrot in the spare basket', () => {
    expect(ring(move(start('demo'), 0, 1))).toBe('done')
    expect(ring(move(move(start('pair'), 0, 1), 1, 2))).toBe('done')

    const spare: Board = { round: 'spare', positions: [3, 1, 2, 0] }
    expect(ring(spare)).toBe('done')
    expect(spare.positions.filter((p) => p === 0)).toHaveLength(1)

    expect(ring({ round: 'share', positions: [1, 2, 2, 1] })).toBe('done')
  })

  it('never rings done when a carrot is missing from the board', () => {
    expect(ring({ round: 'spare', positions: [3, 1, 2] })).toBe('retry')
    expect(ring(start('share'))).toBe('retry')
  })
})

describe('picnic levels', () => {
  const shape = (round: keyof typeof rounds) => [rounds[round].plates, rounds[round].carrots, rounds[round].perPlate]

  it('runs six levels: one each for 2 then 3 friends, one left over, then two each', () => {
    expect(levels.map(l => l.round)).toEqual(['pair', 'trio', 'spare', 'share', 'extra', 'six'])
    expect(levels.map(l => l.task)).toEqual(['pair', 'pair', 'spare', 'share', 'share', 'share'])
    expect(levels.map(l => l.prompt)).toEqual(['picnic.pair', 'picnic.trio', 'picnic.spare',
      'picnic.share', 'picnic.extra', 'picnic.six'])
    expect(levels.map(l => shape(l.round))).toEqual([[2, 2, 1], [3, 3, 1], [3, 4, 1], [2, 4, 2], [2, 5, 2], [3, 6, 2]])
  })

  it('reuses the exact seats of the original rounds', () => {
    expect(rounds.trio.seats).toEqual(rounds.spare.seats)
    expect(rounds.six.seats).toEqual(rounds.spare.seats)
    expect(rounds.extra.seats).toEqual(rounds.share.seats)
    expect(rounds.spare.seats).toEqual([{ x: 0.2, y: 0.64 }, { x: 0.5, y: 0.8 }, { x: 0.8, y: 0.64 }])
    expect(rounds.share.seats).toEqual([{ x: 0.32, y: 0.76 }, { x: 0.68, y: 0.76 }])
  })

  it('rings done only for the right share on the new levels', () => {
    expect(ring({ round: 'trio', positions: [1, 2, 3] })).toBe('done')
    expect(ring({ round: 'trio', positions: [1, 1, 3] })).toBe('retry')
    expect(ring({ round: 'extra', positions: [1, 2, 0, 2, 1] })).toBe('done')
    expect(ring({ round: 'extra', positions: [1, 2, 1, 2, 1] })).toBe('retry')
    expect(ring({ round: 'six', positions: [1, 2, 3, 3, 2, 1] })).toBe('done')
    expect(ring({ round: 'six', positions: [1, 2, 3, 3, 2, 0] })).toBe('retry')
    expect(move(start('six'), 5, 3).positions).toEqual([0, 0, 0, 0, 0, 3])
    expect(move(start('extra'), 0, 3)).toEqual(start('extra'))
  })
})

describe('picnic carrot spots', () => {
  it('keeps the original single row for up to four carrots', () => {
    for (const n of [1, 2, 3, 4]) {
      const gap = n < 3 ? 72 : n === 3 ? 62 : 50
      for (let i = 0; i < n; i++) {
        const rank = i - (n - 1) / 2
        expect(spot(n, i)).toEqual({ dx: rank * gap, dy: Math.abs(rank) * 5, width: n > 2 ? 86 : 101, rank })
      }
    }
  })

  it('fans five or six carrots in one distinct row, nearly upright', () => {
    for (const n of [5, 6]) {
      const all = Array.from({ length: n }, (_, i) => spot(n, i))
      const xs = all.map(s => s.dx)
      // One row, left to right, 36 apart: each carrot shows on its own.
      for (let i = 1; i < n; i++) expect(xs[i]! - xs[i - 1]!).toBe(36)
      expect(xs[0]).toBe(-xs[n - 1]!)
      for (const s of all) {
        expect(s.width).toBe(60)
        expect(Math.abs(s.tilt!)).toBeLessThanOrEqual(12)
        // The row stays within the basket (228 px) and the smallest plate (224 px), give or take a leaf.
        expect(Math.abs(s.dx) + s.width / 2).toBeLessThanOrEqual(120)
      }
      expect(all[0]!.tilt).toBe(-12)
      expect(all[n - 1]!.tilt).toBe(12)
    }
  })
})

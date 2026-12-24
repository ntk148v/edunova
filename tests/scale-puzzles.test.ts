import { expect, it } from 'vitest'
import { generate } from '../scripts/scale-puzzles'
import { puzzle, type Puzzle } from '../src/games/scale/rules'

it('builds a reproducible offline set with a single answer, a near miss and varied positions', () => {
  const batch = generate()
  expect(batch).toEqual(generate())
  expect(batch).toHaveLength(14)
  const positions = new Set<string>()
  const answers = new Set<string>()
  const rows = new Set<string>()
  const values = (p: Puzzle) => p.row.map((b) => b.value)
  for (const p of [puzzle(2, 0), puzzle(2, 1), ...batch]) {
    const row = values(p)
    const total = p.fixed.right[0]!
    expect(row).toHaveLength(5)
    expect(new Set(row).size).toBe(5)
    expect(row.every((x) => Number.isInteger(x) && x > 0 && x <= 9 && x < total)).toBe(true)
    rows.add([...row].sort().join())
    let wins = 0,
      near = false
    row.forEach((a, i) =>
      row.forEach((b, j) => {
        if (i >= j) return
        if (Math.abs(a + b - total) === 1) near = true
        if (a + b !== total) return
        wins++
        answers.add([a, b].sort().join())
        if (batch.includes(p)) positions.add([i, j].join())
      }),
    )
    if (batch.includes(p)) expect(wins).toBe(1)
    else expect(wins).toBeGreaterThan(0)
    if (batch.includes(p)) expect(near).toBe(true)
  }
  for (let n = 8; n <= 14; n++) expect(batch.filter((p) => p.fixed.right[0] === n)).toHaveLength(2)
  expect(positions.size).toBe(10)
  expect(answers.size).toBe(17)
  expect(rows.size).toBe(16)
})

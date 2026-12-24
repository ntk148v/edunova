import { check, puzzle, type Puzzle } from '../src/games/scale/rules'

const choose = (xs: number[], k: number): number[][] =>
  k === 0 ? [[]] : xs.flatMap((x, i) => choose(xs.slice(i + 1), k - 1).map((rest) => [x, ...rest]))
const SLOTS = choose([0, 1, 2, 3, 4], 2)
/** Ignores order, so a shuffled row counts as the same row. */
const key = (row: number[]) => [...row].sort((a, b) => a - b).join()

const build = (total: number, row: number[]): Puzzle => ({
  fixed: { left: [], right: [total] },
  row: row.map((value) => ({ value, pan: 'left' })),
  need: { left: 2, right: 0 },
  pairs: 1,
})

/** Totals 8..14, two puzzles each. Total 7 cannot have exactly one pair. */
export function generate(): Puzzle[] {
  const existing = [puzzle(2, 0), puzzle(2, 1)]
  const seen = new Set(existing.map((p) => key(p.row.map((b) => b.value))))
  const out: Puzzle[] = []
  for (let total = 8; total <= 14; total++) {
    const values = [1, 2, 3, 4, 5, 6, 7, 8, 9].filter((v) => v < total)
    const answers = values.filter(
      (a) =>
        a < total - a &&
        values.includes(total - a) &&
        !existing.some(
          (p) =>
            p.fixed.right[0] === total &&
            p.row.some((b) => b.value === a) &&
            p.row.some((b) => b.value === total - a),
        ),
    )
    for (let n = 0; n < 2; n++) {
      const k = out.length
      const a = answers[(total + n) % answers.length]!
      const pair = k % 2 ? [total - a, a] : [a, total - a]
      const slot = SLOTS[(k * 3) % SLOTS.length]!
      const rows = choose(
        values.filter((v) => !pair.includes(v)),
        3,
      ).map((others) => {
        const row = [...others.slice(k % 3), ...others.slice(0, k % 3)]
        row.splice(slot[0]!, 0, pair[0]!)
        row.splice(slot[1]!, 0, pair[1]!)
        return row
      })
      const row = rows.find((r) => {
        const candidate = build(total, r)
        return (
          !seen.has(key(r)) &&
          SLOTS.filter((s) => check(candidate, new Set(s), []) === 'solved').length === 1 &&
          SLOTS.some(([i, j]) => Math.abs(r[i!]! + r[j!]! - total) === 1)
        )
      })
      if (!row) throw new Error(`No puzzle for total ${total}`)
      seen.add(key(row))
      out.push(build(total, row))
    }
  }
  return out
}

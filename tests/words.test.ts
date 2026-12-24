import { afterEach, describe, expect, it, vi } from 'vitest'
import { check, pick, solution, start, text, undo, WORDS, type State, type Word } from '../src/games/words/rules'

function spell(state: State, word: string): State {
  return [...word].reduce((s, letter) => {
    const i = s.tray.findIndex((c, n) => c === letter && !s.picked.includes(n))
    expect(i).toBeGreaterThanOrEqual(0)
    return pick(s, i)
  }, state)
}

const cases: [number, number, Word[], number][] = [
  [1, 0, ['leaf'], 0],
  [1, 1, ['chick'], 0],
  [2, 0, ['duck'], 0],
  [2, 1, ['frog'], 0],
  [3, 0, ['bong'], 1],
  [3, 1, ['lotus'], 1],
  [4, 0, ['buffalo'], 1],
  [4, 1, ['basket'], 1],
  [5, 0, ['bell'], 2],
  [5, 1, ['house'], 1],
  [6, 0, ['chick', 'duck'], 1],
  [6, 1, ['leaf', 'lotus'], 1],
]

afterEach(() => vi.restoreAllMocks())

describe('words rules', () => {
  it.each(cases)('level %i round %i can be solved', (level, round, words, extra) => {
    const s = start(level, round)
    const target = words.map((w) => WORDS[w]).join('')
    expect(s.words).toEqual(words)
    expect(solution(s)).toBe(target)
    expect(s.tray).toHaveLength([...target].length + extra)
    expect(s.tray.every((c) => c === c.normalize('NFC').toLowerCase() && [...c].length === 1)).toBe(true)
    expect(check(spell(s, target))).toBe('win')
  })

  it('repeats variants by round parity', () => {
    expect(start(1, 2).words).toEqual(['leaf'])
    expect(start(1, 3).words).toEqual(['chick'])
  })

  it.each([0, 0.5, 0.999999])('never starts solved when random is %f', (value) => {
    vi.spyOn(Math, 'random').mockReturnValue(value)
    for (const [level, round] of cases) {
      const s = start(level, round)
      expect(s.tray.join('').startsWith(solution(s))).toBe(false)
    }
  })

  it.each([
    [4, 1, 'gió'],
    [5, 1, 'nhá'],
  ])('rejects the wrong tone at level %i', (level, round, wrong) => {
    const s = spell(start(level, round), wrong)
    expect(text(s)).toBe(wrong)
    expect(check(s)).toBe('wrong')
  })

  it('toggles, undoes and corrects a mistake', () => {
    let s = spell(start(4, 1), 'gió')
    const last = s.picked[2]!
    s = pick(s, last)
    expect(text(s)).toBe('gi')
    expect(check(s)).toBe('short')
    expect(check(spell(s, 'ỏ'))).toBe('win')
    expect(text(undo(s))).toBe('g')
    expect(text(pick(s, s.picked[0]!))).toBe('·i')
  })

  it('fills the removed middle letter and undoes just that replacement', () => {
    const s = spell(start(4, 0), 'trau')
    const hole = pick(s, s.tray.indexOf('a'))
    expect(text(hole)).toBe('tr·u')
    expect(check(hole)).toBe('short')
    const corrected = spell(hole, 'â')
    expect(check(corrected)).toBe('win')
    expect(undo(corrected)).toEqual(hole)
  })

  it('refuses extra and invalid picks', () => {
    const s = spell(start(4, 1), 'giỏ')
    const unused = s.tray.findIndex((_, i) => !s.picked.includes(i))
    expect(pick(s, unused)).toBe(s)
    const empty = start(1, 0)
    expect(pick(empty, -1)).toBe(empty)
    expect(pick(empty, 99)).toBe(empty)
  })
})

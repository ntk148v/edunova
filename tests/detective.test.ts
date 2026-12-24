import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  LEVELS,
  ask,
  choose,
  has,
  phase,
  start,
  undo,
  type Friend,
  type Question,
  type State,
} from '../src/games/detective/rules'

const ALL: Friend[] = ['A', 'B', 'C', 'D', 'E', 'F']
const NUMBERS = [1, 2, 3, 4, 5, 6]
const OPENERS: [number, Question[]][] = [
  [1, ['bell']],
  [2, ['leaf']],
  [3, ['bell', 'leaf']],
  [4, ['bell', 'leaf']],
  [5, ['bridge', 'bell', 'leaf']],
  [6, ['bridge', 'bell', 'leaf']],
]

const config = (level: number) => LEVELS[level - 1]!
const game = (level: number, secret: Friend): State => ({ ...start(level), secret })
const visible = (s: State) => s.order.filter((f) => !s.hidden.includes(f))
const hideAll = (s: State) => s.order.reduce((next, f) => (phase(next) === 'hide' ? choose(next, f) : next), s)
const turn = (s: State, q: Question) => hideAll(ask(s, q))
const secrets = (level: number) => config(level).friends.map((f) => game(level, f))

// A group holds the states that the child cannot yet tell apart.
function opens(group: State[], q: Question, budget: number): boolean {
  if (budget < 1) return false
  const next: State[] = []
  for (const state of group) {
    const after = turn(state, q)
    if (after.clues.length === state.clues.length) return false
    next.push(after)
  }
  return [true, false].every((yes) => {
    const part = next.filter((s) => s.clues[s.clues.length - 1]?.yes === yes)
    return part.length === 0 || solvable(part, budget - 1)
  })
}

function solvable(group: State[], budget: number): boolean {
  if (group.length === 1) return true
  return config(group[0]!.level).questions.some((q) => opens(group, q, budget))
}

function finish(state: State): State {
  let s = state
  while (phase(s) === 'ask') {
    const group = visible(s).map((secret) => ({ ...s, secret }))
    const budget = config(s.level).limit - s.clues.length
    const q = config(s.level).questions.find((item) => opens(group, item, budget))
    if (!q) return s
    s = turn(s, q)
  }
  expect(phase(s)).toBe('pick')
  expect(visible(s)).toEqual([s.secret])
  return choose(s, s.secret)
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('detective data', () => {
  it.each<[Friend, boolean, boolean, boolean, boolean]>([
    ['A', true, true, true, false],
    ['B', true, true, false, false],
    ['C', true, false, true, false],
    ['D', false, true, false, false],
    ['E', false, false, true, true],
    ['F', false, false, false, false],
  ])('has the traits of %s', (f, bridge, bell, leaf, frog) => {
    expect([has(f, 'bridge'), has(f, 'bell'), has(f, 'leaf'), has(f, 'frog')]).toEqual([bridge, bell, leaf, frog])
  })

  it('defines the six levels', () => {
    expect(LEVELS).toEqual([
      { friends: ['A', 'C'], questions: ['bell'], limit: 1 },
      { friends: ['A', 'B'], questions: ['bell', 'leaf'], limit: 1 },
      { friends: ['A', 'B', 'C', 'F'], questions: ['bell', 'leaf'], limit: 2 },
      { friends: ['A', 'B', 'C', 'F'], questions: ['bridge', 'bell', 'leaf'], limit: 2 },
      { friends: ALL, questions: ['bridge', 'bell', 'leaf'], limit: 3 },
      { friends: ALL, questions: ['bridge', 'bell', 'leaf', 'frog'], limit: 3 },
    ])
  })
})

describe('start', () => {
  it.each(NUMBERS)('creates a clean state for level %i', (level) => {
    const s = start(level)
    expect(s).toMatchObject({ level, clues: [], hidden: [], tried: [], done: false })
    expect([...s.order].sort()).toEqual(config(level).friends)
    expect(config(level).friends).toContain(s.secret)
    expect(phase(s)).toBe('ask')
  })

  it.each(NUMBERS)('can select every secret and excludes the previous one in level %i', (level) => {
    const { friends } = config(level)
    for (const previous of [undefined, ...friends]) {
      const candidates = friends.filter((f) => f !== previous)
      const found = candidates.map((_, i) => {
        vi.spyOn(Math, 'random').mockReturnValue((i + 0.5) / candidates.length)
        return start(level, previous).secret
      })
      expect(found).toEqual(candidates)
    }
  })

  it('shuffles positions without changing the level data', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0)
    expect(start(5).order).toEqual(ALL)
    vi.spyOn(Math, 'random').mockReturnValue(0.999)
    expect(start(5).order).toEqual([...ALL].reverse())
    expect(config(5).friends).toEqual(ALL)
  })

  it.each([0, 7, 1.5, Number.NaN])('rejects level %s', (level) => {
    expect(() => start(level)).toThrow(RangeError)
  })
})

describe('strategies and limits', () => {
  it.each(OPENERS)('finds exactly the guaranteed openers in level %i', (level, openers) => {
    const { questions, limit } = config(level)
    expect(questions.filter((q) => opens(secrets(level), q, limit))).toEqual(openers)
  })

  it.each(NUMBERS)('needs the full question limit in level %i', (level) => {
    const { limit } = config(level)
    expect(solvable(secrets(level), limit)).toBe(true)
    expect(solvable(secrets(level), limit - 1)).toBe(false)
  })

  it.each(OPENERS)('solves every secret after each guaranteed opener in level %i', (level, openers) => {
    for (const opener of openers) {
      for (const secret of config(level).friends) {
        const end = finish(turn(game(level, secret), opener))
        expect(end.done).toBe(true)
        expect(end.secret).toBe(secret)
        expect(end.clues.length).toBeLessThanOrEqual(config(level).limit)
      }
    }
  })
})

describe('actions', () => {
  it('records yes and no answers and requires each correct flip', () => {
    const initial = game(5, 'D')
    let s = ask(initial, 'bell')
    expect(s.clues).toEqual([{ question: 'bell', yes: true }])
    expect(s.hidden).toEqual([])
    expect(phase(s)).toBe('hide')
    expect(ask(s, 'leaf')).toBe(s)
    expect(choose(s, 'A')).toBe(s)
    expect(choose(s, 'D')).toBe(s)
    s = choose(s, 'C')
    expect(s.hidden).toEqual(['C'])
    expect(choose(s, 'C')).toBe(s)
    expect(phase(s)).toBe('hide')
    s = hideAll(s)
    expect(phase(s)).toBe('ask')
    expect(ask(s, 'bell')).toBe(s)
    s = ask(s, 'bridge')
    expect(s.clues[1]).toEqual({ question: 'bridge', yes: false })
  })

  it('rejects an early guess, an absent friend and an absent question', () => {
    const s = game(1, 'A')
    expect(choose(s, 'A')).toBe(s)
    expect(choose(s, 'B')).toBe(s)
    expect(ask(s, 'leaf')).toBe(s)
    expect(undo(s)).toBe(s)
  })

  it('accepts only the last friend and locks a completed game', () => {
    const picking = turn(game(1, 'A'), 'bell')
    expect(phase(picking)).toBe('pick')
    expect(ask(picking, 'bell')).toBe(picking)
    expect(choose(picking, 'C')).toBe(picking)
    const done = choose(picking, 'A')
    expect(phase(done)).toBe('done')
    expect(ask(done, 'bell')).toBe(done)
    expect(choose(done, 'A')).toBe(done)
    expect(undo(done)).toBe(done)
  })

  it('counts a question that removes nobody', () => {
    const s = ask(game(2, 'A'), 'bell')
    expect(s.clues).toHaveLength(1)
    expect(s.hidden).toEqual([])
    expect(phase(s)).toBe('stuck')
  })

  it('locks a stuck game and returns the question turn on undo', () => {
    const stuck = turn(turn(game(4, 'A'), 'bridge'), 'bell')
    expect(phase(stuck)).toBe('stuck')
    expect(ask(stuck, 'leaf')).toBe(stuck)
    expect(choose(stuck, 'A')).toBe(stuck)
    const back = undo(stuck)
    expect(back.secret).toBe('A')
    expect(back.order).toEqual(stuck.order)
    expect(back.hidden).toEqual(['F'])
    expect(back.tried).toEqual(['bell'])
    expect(phase(back)).toBe('ask')
    const again = turn(back, 'bell')
    expect(again.clues).toEqual(stuck.clues)
    expect(undo(again).tried).toEqual(['bell'])
  })

  it('derives hidden friends from retained clues after partial flips', () => {
    const first = turn(game(5, 'D'), 'bell')
    const partial = choose(ask(first, 'bridge'), 'A')
    expect(phase(partial)).toBe('hide')
    const back = undo(partial)
    expect([...back.hidden].sort()).toEqual(['C', 'E', 'F'])
    expect(back.tried).toEqual(['bridge'])
    expect(phase(back)).toBe('ask')
    const empty = undo(back)
    expect(empty.clues).toEqual([])
    expect(empty.hidden).toEqual([])
    expect(empty.tried).toEqual(['bridge', 'bell'])
  })

  it('does not mutate earlier states', () => {
    const initial = game(5, 'D')
    const asked = ask(initial, 'bell')
    const flipped = choose(asked, 'C')
    const snapshot = structuredClone([initial, asked, flipped])
    undo(flipped)
    const done = finish(hideAll(flipped))
    expect(done.done).toBe(true)
    expect([initial, asked, flipped]).toEqual(snapshot)
  })
})

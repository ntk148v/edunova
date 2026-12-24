export type Friend = 'A' | 'B' | 'C' | 'D' | 'E' | 'F'
export type Question = 'bell' | 'leaf' | 'bridge' | 'frog'
export type State = {
  level: number
  secret: Friend
  order: Friend[]
  clues: { question: Question; yes: boolean }[]
  hidden: Friend[]
  tried: Question[]
  done: boolean
}

const TRAITS: Record<Question, readonly Friend[]> = {
  bridge: ['A', 'B', 'C'],
  bell: ['A', 'B', 'D'],
  leaf: ['A', 'C', 'E'],
  frog: ['E'],
}

export function has(friend: Friend, q: Question): boolean {
  return TRAITS[q].includes(friend)
}

export const LEVELS: readonly {
  readonly friends: readonly Friend[]
  readonly questions: readonly Question[]
  readonly limit: number
}[] = [
  { friends: ['A', 'C'], questions: ['bell'], limit: 1 },
  { friends: ['A', 'B'], questions: ['bell', 'leaf'], limit: 1 },
  { friends: ['A', 'B', 'C', 'F'], questions: ['bell', 'leaf'], limit: 2 },
  { friends: ['A', 'B', 'C', 'F'], questions: ['bridge', 'bell', 'leaf'], limit: 2 },
  { friends: ['A', 'B', 'C', 'D', 'E', 'F'], questions: ['bridge', 'bell', 'leaf'], limit: 3 },
  { friends: ['A', 'B', 'C', 'D', 'E', 'F'], questions: ['bridge', 'bell', 'leaf', 'frog'], limit: 3 },
]

function config(level: number) {
  const found = LEVELS[level - 1]
  if (!found) throw new RangeError(`Invalid level: ${level}`)
  return found
}

function randomIndex(length: number): number {
  return Math.floor(Math.random() * length)
}

function contradicts(friend: Friend, clues: State['clues']): boolean {
  return clues.some((clue) => has(friend, clue.question) !== clue.yes)
}

export function start(level: number, previous?: Friend): State {
  const { friends } = config(level)
  const candidates = friends.filter((friend) => friend !== previous)
  const secret = candidates[randomIndex(candidates.length)]!
  const pool = [...friends]
  const order: Friend[] = []
  while (pool.length) order.push(...pool.splice(randomIndex(pool.length), 1))
  return { level, secret, order, clues: [], hidden: [], tried: [], done: false }
}

export function phase(s: State): 'ask' | 'hide' | 'pick' | 'stuck' | 'done' {
  if (s.done) return 'done'
  const visible = s.order.filter((friend) => !s.hidden.includes(friend))
  if (visible.some((friend) => contradicts(friend, s.clues))) return 'hide'
  if (visible.length === 1) return 'pick'
  return s.clues.length >= config(s.level).limit ? 'stuck' : 'ask'
}

export function ask(s: State, q: Question): State {
  if (
    phase(s) !== 'ask' ||
    !config(s.level).questions.includes(q) ||
    s.clues.some((clue) => clue.question === q)
  ) {
    return s
  }
  return { ...s, clues: [...s.clues, { question: q, yes: has(s.secret, q) }] }
}

export function choose(s: State, f: Friend): State {
  if (!s.order.includes(f) || s.hidden.includes(f)) return s
  const current = phase(s)
  if (current === 'hide' && contradicts(f, s.clues)) return { ...s, hidden: [...s.hidden, f] }
  if (current === 'pick' && f === s.secret) return { ...s, done: true }
  return s
}

export function undo(s: State): State {
  const last = s.clues[s.clues.length - 1]
  if (s.done || !last) return s
  const clues = s.clues.slice(0, -1)
  return {
    ...s,
    clues,
    hidden: s.order.filter((friend) => contradicts(friend, clues)),
    tried: s.tried.includes(last.question) ? s.tried : [...s.tried, last.question],
  }
}

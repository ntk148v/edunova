export const WORDS = {
  leaf: 'lá',
  chick: 'gà',
  duck: 'vịt',
  frog: 'ếch',
  bong: 'thỏ',
  lotus: 'sen',
  buffalo: 'trâu',
  bell: 'chuông',
  basket: 'giỏ',
  house: 'nhà',
} as const
export type Word = keyof typeof WORDS
export type State = { words: Word[]; tray: string[]; picked: (number | null)[]; order: number[] }

type Variant = { words: Word[]; extra: string[] }
const v = (words: Word[], ...extra: string[]): Variant => ({ words, extra })

const LEVELS: Variant[][] = [
  [v(['leaf']), v(['chick'])],
  [v(['duck']), v(['frog'])],
  [v(['bong'], 'a'), v(['lotus'], 'm')],
  [v(['buffalo'], 'a'), v(['basket'], 'ó')],
  [v(['bell'], 'o', 'ơ'), v(['house'], 'á')],
  [v(['chick', 'duck'], 'a'), v(['leaf', 'lotus'], 'à')],
]

const letters = (text: string): string[] => [...text.normalize('NFC')]
const answer = (words: Word[]): string =>
  words
    .map((w) => WORDS[w])
    .join('')
    .normalize('NFC')

function shuffle(items: string[]): string[] {
  return items
    .map((item) => ({ item, key: Math.random() }))
    .sort((a, b) => a.key - b.key)
    .map(({ item }) => item)
}

export function start(level: number, round: number): State {
  const variant = LEVELS[level - 1]?.[round % 2]
  if (!variant) throw new RangeError(`No level ${level}, round ${round}`)
  const target = answer(variant.words)
  const source = [...letters(target), ...variant.extra]
  let tray = shuffle(source)
  if (tray.join('').startsWith(target)) tray = [...tray.slice(1), ...tray.slice(0, 1)]
  return { words: [...variant.words], tray, picked: [], order: [] }
}

export function solution(s: State): string {
  return answer(s.words)
}

export function text(s: State): string {
  return s.picked.map((i) => (i === null ? '·' : s.tray[i])).join('')
}

/** A removed tile leaves a hole. The next letter fills it without shifting the others. */
export function pick(s: State, i: number): State {
  if (s.tray[i] === undefined) return s
  const picked = [...s.picked]
  const slot = picked.indexOf(i)
  if (slot >= 0) {
    picked[slot] = null
    while (picked.at(-1) === null) picked.pop()
    return { ...s, picked, order: s.order.filter((index) => index !== i) }
  }
  const hole = picked.indexOf(null)
  if (hole >= 0) picked[hole] = i
  else if (picked.length < letters(solution(s)).length) picked.push(i)
  else return s
  return { ...s, picked, order: [...s.order, i] }
}

export function undo(s: State): State {
  const last = s.order.at(-1)
  return last === undefined ? s : pick(s, last)
}

export function check(s: State): 'short' | 'wrong' | 'win' {
  if (s.order.length < letters(solution(s)).length) return 'short'
  return text(s) === solution(s) ? 'win' : 'wrong'
}

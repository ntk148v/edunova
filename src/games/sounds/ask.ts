/** Taps since the last question before Nova may ask again. */
const TAPS = 4
/** Quiet time before a question. */
const QUIET = 4000
/** The asked animal starts to sway after this long. */
const WIGGLE = 6000
/** A question nobody answers closes on its own. */
const OPEN = 15000

export interface Asker {
  tapped(target: string, at: number): 'found' | 'plain'
  due(at: number, quietSince: number): boolean
  ask(at: number, choices: string[]): string
  current(): string | null
  wiggle(at: number): boolean
  expire(at: number): void
}

/** The where-is rules of Chạm bạn kêu. A wrong tap is never wrong: it is just a tap. */
export function createAsker({ random }: { random: () => number }): Asker {
  let taps = 0
  let asked: string | null = null
  let askedAt = 0
  let last: string | null = null
  return {
    tapped(target) {
      taps += 1
      if (asked && target === asked) {
        asked = null
        return 'found'
      }
      return 'plain'
    },
    due: (at, quietSince) => !asked && taps >= TAPS && at - quietSince >= QUIET,
    ask(at, choices) {
      const pool = choices.length > 1 ? choices.filter(id => id !== last) : choices
      const id = pool[Math.floor(random() * pool.length)]!
      asked = last = id
      askedAt = at
      taps = 0
      return id
    },
    current: () => asked,
    wiggle: at => asked !== null && at - askedAt >= WIGGLE,
    expire(at) {
      if (asked && at - askedAt >= OPEN) asked = null
    },
  }
}

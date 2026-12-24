export interface Point { x: number; y: number }

/** A lantern to light (and, with `to`, to swing from) or a basket with a chick to pull in. */
export interface Target extends Point {
  id: string
  kind: 'lantern' | 'basket'
  /** The perch where a swing on this lantern lands. */
  to?: string
  /** The basket that must be pulled in before the silk can take this target. */
  key?: string
}

export interface Perch extends Point {
  /** The targets the silk can reach from here. */
  reach: string[]
}

export type Goal = { kind: 'light' } | { kind: 'reach'; perch: string } | { kind: 'rescue' }

export interface Level {
  /** Silk available for the whole level; null never runs out. */
  silk: number | null
  goal: Goal
  perches: Record<string, Perch>
  targets: Target[]
}

export interface State {
  /** The perch the hero stands on. */
  at: string
  /** Targets already shot, in order. */
  used: string[]
  silk: number | null
}

const lamp = (id: string, x: number, y: number, to?: string): Target => ({ id, kind: 'lantern', x, y, ...to && { to } })
const basket = (id: string, x: number, y: number): Target => ({ id, kind: 'basket', x, y })
const perch = (x: number, y: number, ...reach: string[]): Perch => ({ x, y, reach })

export const FREE: Level = {
  silk: null,
  goal: { kind: 'light' },
  perches: { start: perch(130, 620, 'left', 'middle', 'right') },
  targets: [lamp('left', 222, 306), lamp('middle', 600, 188), lamp('right', 978, 306)],
}

const levels: Level[] = [
  // 1: either lantern will do.
  {
    silk: null, goal: { kind: 'light' },
    perches: { start: perch(130, 620, 'a', 'b') },
    targets: [lamp('a', 420, 250), lamp('b', 800, 250)],
  },
  // 2: one swing to the star.
  {
    silk: null, goal: { kind: 'reach', perch: 'ledge' },
    perches: { start: perch(130, 620, 'a'), ledge: perch(860, 540) },
    targets: [lamp('a', 500, 210, 'ledge')],
  },
  // 3: swing close enough, then pull.
  {
    silk: null, goal: { kind: 'rescue' },
    perches: { start: perch(130, 620, 'a'), ledge: perch(720, 540, 'k1') },
    targets: [lamp('a', 430, 210, 'ledge'), basket('k1', 1030, 340)],
  },
  // 4: three swings across the river.
  {
    silk: null, goal: { kind: 'reach', perch: 'far' },
    perches: {
      start: perch(130, 620, 'a'), p1: perch(430, 550, 'b'), p2: perch(720, 540, 'c'), far: perch(1080, 610),
    },
    targets: [lamp('a', 300, 250, 'p1'), lamp('b', 600, 200, 'p2'), lamp('c', 920, 270, 'far')],
  },
  // 5: two chicks, either side first. Pull before swinging away.
  {
    silk: null, goal: { kind: 'rescue' },
    perches: { start: perch(130, 620, 'a', 'd'), p1: perch(360, 540, 'k1', 'd'), p2: perch(860, 560, 'k2', 'a') },
    targets: [lamp('a', 420, 220, 'p1'), lamp('d', 760, 200, 'p2'), basket('k1', 170, 340), basket('k2', 1060, 370)],
  },
  // 6: five threads, two good routes. Lantern d swings back home and wastes one.
  {
    silk: 5, goal: { kind: 'rescue' },
    perches: {
      start: perch(130, 620, 'a', 'b', 'd'), p1: perch(360, 560, 'k1', 'b'),
      p2: perch(650, 590, 'c', 'a'), p3: perch(920, 580, 'k2', 'a'),
    },
    targets: [
      lamp('a', 370, 240, 'p1'), lamp('b', 610, 190, 'p2'), lamp('c', 850, 230, 'p3'), lamp('d', 510, 395, 'start'),
      basket('k1', 140, 330), basket('k2', 1085, 360),
    ],
  },
]
export const LEVELS = levels.length

/**
 * Optional extra, outside the six levels: three chicks, six threads, two good routes.
 * The golden key in basket k1 opens the gate over lantern c.
 */
export const TRIO: Level = {
  silk: 6, goal: { kind: 'rescue' },
  perches: {
    start: perch(130, 630, 'a', 'b'), p1: perch(320, 635, 'k1', 'b', 'c'),
    p2: perch(700, 640, 'k2', 'a'), p3: perch(890, 640, 'k3', 'b'),
  },
  targets: [
    lamp('a', 325, 210, 'p1'), lamp('b', 600, 165, 'p2'), { ...lamp('c', 890, 200, 'p3'), key: 'k1' },
    basket('k1', 130, 345), basket('k2', 510, 390), basket('k3', 1070, 380),
  ],
}

/** A requested level, kept within 1..6. */
export function clamp(n: number) {
  return Math.min(LEVELS, Math.max(1, Math.trunc(n) || 1))
}

export const levelAt = (n: number) => levels[clamp(n) - 1]!

export const start = (level: Level): State => ({ at: 'start', used: [], silk: level.silk })

export function won(level: Level, s: State) {
  const { goal } = level
  if (goal.kind === 'light') return s.used.length > 0
  if (goal.kind === 'reach') return s.at === goal.perch
  return level.targets.every(t => t.kind !== 'basket' || s.used.includes(t.id))
}

export type Shot =
  /** Nothing happens: the target is spent, the silk is gone or the round is over. */
  | { kind: 'closed' }
  /** Its key is still in a basket. It costs no silk. */
  | { kind: 'locked' }
  /** Too far from this perch. It costs no silk. */
  | { kind: 'far' }
  | { kind: 'light' | 'swing' | 'pull'; state: State }

export function shoot(level: Level, s: State, id: string): Shot {
  const target = level.targets.find(t => t.id === id)
  if (!target || s.used.includes(id) || s.silk === 0 || won(level, s)) return { kind: 'closed' }
  if (target.key && !s.used.includes(target.key)) return { kind: 'locked' }
  if (!level.perches[s.at]!.reach.includes(id)) return { kind: 'far' }
  const state = { at: target.to ?? s.at, used: [...s.used, id], silk: s.silk === null ? null : s.silk - 1 }
  return { kind: target.kind === 'basket' ? 'pull' : target.to ? 'swing' : 'light', state }
}

/** The shortest list of shots that wins from here, or null at a dead end. */
export function solve(level: Level, from: State): string[] | null {
  const queue: [State, string[]][] = [[from, []]]
  for (const [s, path] of queue) {
    if (won(level, s)) return path
    for (const { id } of level.targets) {
      const shot = shoot(level, s, id)
      if ('state' in shot) queue.push([shot.state, [...path, id]])
    }
  }
  return null
}

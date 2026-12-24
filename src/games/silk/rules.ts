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

/** The hand attachment in the 1200 × 720 world, shared by aiming, animation and the rules. */
export const paw = (p: Point): Point => ({ x: p.x + 70, y: p.y - 119 })
export const RANGE = 420
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

export type Goal = { kind: 'light' } | { kind: 'reach'; perch: string } | { kind: 'rescue' }

export interface Level {
  /** Silk available for the whole level; null never runs out. */
  silk: number | null
  goal: Goal
  perches: Record<string, Point>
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
const perch = (x: number, y: number): Point => ({ x, y })

export const FREE: Level = {
  silk: null,
  goal: { kind: 'light' },
  perches: { start: perch(530, 620) },
  targets: [lamp('left', 260, 306), lamp('middle', 600, 188), lamp('right', 940, 306)],
}

const levels: Level[] = [
  {
    silk: null, goal: { kind: 'light' },
    perches: { start: perch(530, 620) },
    targets: [lamp('a', 420, 250), lamp('b', 800, 250)],
  },
  {
    silk: null, goal: { kind: 'reach', perch: 'ledge' },
    perches: { start: perch(130, 620), ledge: perch(765, 555) },
    targets: [lamp('a', 485, 245, 'ledge')],
  },
  {
    silk: null, goal: { kind: 'rescue' },
    perches: { start: perch(130, 620), ledge: perch(720, 540) },
    targets: [lamp('a', 430, 210, 'ledge'), basket('k1', 1030, 340)],
  },
  {
    silk: null, goal: { kind: 'reach', perch: 'far' },
    perches: {
      start: perch(130, 620), p1: perch(430, 550), p2: perch(720, 540), far: perch(1080, 610),
    },
    targets: [lamp('a', 300, 250, 'p1'), lamp('b', 600, 200, 'p2'), lamp('c', 920, 270, 'far')],
  },
  // Start between the chicks. Either swing brings exactly one basket into range.
  {
    silk: null, goal: { kind: 'rescue' },
    perches: { start: perch(530, 650), p1: perch(285, 555), p2: perch(780, 575) },
    targets: [lamp('a', 490, 320, 'p1'), lamp('d', 720, 295, 'p2'), basket('k1', 120, 275), basket('k2', 1080, 285)],
  },
  // Five threads for two rescues. The leftmost lantern leads to a real detour.
  {
    silk: 5, goal: { kind: 'rescue' },
    perches: {
      start: perch(315, 650), p1: perch(520, 595), p2: perch(750, 650),
      p3: perch(945, 620), detour: perch(115, 565),
    },
    targets: [
      lamp('a', 715, 340, 'p1'), lamp('b', 490, 290, 'p2'), lamp('c', 1070, 350, 'p3'), lamp('d', 125, 255, 'detour'),
      basket('k1', 640, 120), basket('k2', 1050, 115),
    ],
  },
]
export const LEVELS = levels.length

/** The golden key in basket k1 opens the gate over lantern c. */
export const TRIO: Level = {
  silk: 6, goal: { kind: 'rescue' },
  perches: {
    start: perch(455, 655), p1: perch(655, 610), p2: perch(925, 645), p3: perch(265, 555),
  },
  targets: [
    lamp('a', 850, 365, 'p1'), lamp('b', 665, 302, 'p2'), { ...lamp('c', 390, 270, 'p3'), key: 'k1' },
    basket('k1', 835, 115), basket('k2', 1080, 200), basket('k3', 120, 240),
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
  if (distance(paw(level.perches[s.at]!), target) > RANGE) return { kind: 'far' }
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

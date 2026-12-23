/**
 * Hand shape read from one frame. 'uncertain' never changes what the child holds.
 * 'point' is the index finger alone: only a scene that opts in pops with it.
 * 'silk' is the index and little finger out, the middle and ring finger curled: only a scene that opts in shoots with it.
 */
export type Pose = 'open' | 'closed' | 'point' | 'silk' | 'uncertain'

/** One MediaPipe hand landmark in normalized image coordinates. */
export interface Landmark {
  x: number
  y: number
  z?: number
}

// Base, middle joint, last joint and tip of the index, middle, ring and little fingers.
// The thumb folds differently from child to child, so it does not vote.
const fingers = [[5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]] as const

/**
 * Classify an open palm, a fist or a pointing index finger from distances and angles only, so the
 * result does not depend on hand size, distance to the camera or rotation.
 * `aspect` is the video width divided by its height: MediaPipe normalizes x
 * and z by the width and y by the height.
 */
export function classifyPose(points: readonly Landmark[], aspect = 1): Pose {
  if (points.length < 21) return 'uncertain'
  const p = points.map(({ x, y, z = 0 }) => [x * aspect, y, z * aspect] as const)
  if (p.some(v => !v.every(Number.isFinite))) return 'uncertain'
  const sub = (a: number, b: number) => [p[a]![0] - p[b]![0], p[a]![1] - p[b]![1], p[a]![2] - p[b]![2]]
  const length = (v: number[]) => Math.hypot(v[0]!, v[1]!, v[2]!)
  const distance = (a: number, b: number) => length(sub(a, b))
  if (distance(0, 9) < 1e-4 || distance(5, 17) < 1e-4) return 'uncertain'

  let extended = 0
  let curled = 0
  let index = false
  // Per finger, index first: true extended, false curled, null in between.
  const shape: (boolean | null)[] = []
  for (const [base, middle, last, tip] of fingers) {
    // An extended tip lies far beyond its base. A folded tip comes back towards the wrist.
    const reach = distance(0, tip) / Math.max(1e-4, distance(0, base))
    const first = sub(middle, base)
    const end = sub(tip, last)
    const bend = (first[0]! * end[0]! + first[1]! * end[1]! + first[2]! * end[2]!) /
      Math.max(1e-8, length(first) * length(end))
    if (reach > 1.5 && bend > 0.7) {
      extended++
      if (tip === 8) index = true
      shape.push(true)
    } else if (reach < 1.25 || bend < -0.2) {
      curled++
      shape.push(false)
    } else shape.push(null)
  }
  if (extended >= 3 && curled === 0) return 'open'
  if (curled >= 3 && extended === 0) return 'closed'
  if (index && extended === 1 && curled === 3) return 'point'
  if (shape[0] === true && shape[1] === false && shape[2] === false && shape[3] === true) return 'silk'
  return 'uncertain'
}

/** A change of a stable hand shape: closing an open hand, or opening a closed one. */
export type GripEdge = 'grip' | 'release'

export interface Grip {
  /** Feed one frame. Returns an edge only on the frame where a new shape becomes stable. */
  sample(pose: Pose | undefined, ms: number): GripEdge | null
  stable(): 'open' | 'closed' | null
  /** False after a reset until a shape is stable again. */
  confirmed(): boolean
  /** Forget the hand. A child still carrying an item is assumed to hold a fist. */
  reset(assume?: 'closed'): void
}

/** A shape counts after this many frames and milliseconds without interruption. */
export const STABLE_SAMPLES = 3
export const STABLE_MS = 120

export function createGrip(): Grip {
  let stable: 'open' | 'closed' | null = null
  let confirmed = false
  let run: { pose: 'open' | 'closed'; since: number; count: number } | null = null

  return {
    sample(pose, ms) {
      // A pointing finger neither picks up nor drops.
      if (pose !== 'open' && pose !== 'closed') {
        run = null
        return null
      }
      if (run?.pose !== pose) run = { pose, since: ms, count: 0 }
      run.count++
      if (run.count < STABLE_SAMPLES || ms - run.since < STABLE_MS) return null
      if (stable === pose && confirmed) return null
      const previous = stable
      stable = pose
      confirmed = true
      if (previous === 'open' && pose === 'closed') return 'grip'
      if (previous === 'closed' && pose === 'open') return 'release'
      return null
    },
    stable: () => stable,
    confirmed: () => confirmed,
    reset(assume) {
      stable = assume ?? null
      confirmed = false
      run = null
    },
  }
}

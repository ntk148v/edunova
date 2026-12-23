import { describe, expect, it } from 'vitest'
import { classifyPose, createGrip, type Landmark } from '../src/input/grip'

// A flat right hand: wrist at the origin, fingers along -y. Units are palm lengths.
const bases = [[-0.45, -0.85], [-0.15, -1], [0.15, -0.95], [0.4, -0.8]] as const
const lengths = [0.95, 1.05, 0.95, 0.75]

function hand(curl: readonly number[]): Landmark[] {
  const points: Landmark[] = [{ x: 0, y: 0, z: 0 }]
  // Thumb: never used by the classifier.
  for (let i = 1; i <= 4; i++) points.push({ x: -0.3 - i * 0.15, y: -0.2 * i, z: 0 })
  bases.forEach(([bx, by], finger) => {
    const length = lengths[finger]!
    const bend = curl[finger]!
    points.push({ x: bx, y: by, z: 0 })
    // Each joint bends by the same angle around the x axis, so a fist folds the tip back towards the palm.
    let angle = 0
    let x = bx, y = by, z = 0
    for (const part of [0.45, 0.3, 0.25]) {
      angle += bend
      y -= Math.cos(angle) * length * part
      z -= Math.sin(angle) * length * part
      points.push({ x, y, z })
    }
  })
  return points
}

/** Rotate, scale and move a hand the way a camera sees it in normalized coordinates. */
function view(points: Landmark[], { angle = 0, scale = 0.15, x = 0.5, y = 0.6, aspect = 1, tilt = 0 } = {}) {
  return points.map(p => {
    const ty = p.y * Math.cos(tilt) - p.z! * Math.sin(tilt)
    const tz = p.y * Math.sin(tilt) + p.z! * Math.cos(tilt)
    const rx = p.x * Math.cos(angle) - ty * Math.sin(angle)
    const ry = p.x * Math.sin(angle) + ty * Math.cos(angle)
    return { x: x + rx * scale / aspect, y: y + ry * scale, z: tz * scale / aspect }
  })
}

const open = hand([0.05, 0.05, 0.05, 0.1])
const fist = hand([1.45, 1.45, 1.45, 1.45])
const point = hand([0.05, 1.45, 1.45, 1.45])

describe('classifyPose', () => {
  it('separates an open palm from a fist at any size, rotation and frame shape', () => {
    for (const angle of [0, 0.8, Math.PI / 2, Math.PI, -2.2]) {
      for (const scale of [0.06, 0.15, 0.3]) {
        for (const aspect of [1, 4 / 3, 16 / 9]) {
          expect(classifyPose(view(open, { angle, scale, aspect }), aspect)).toBe('open')
          expect(classifyPose(view(fist, { angle, scale, aspect }), aspect)).toBe('closed')
        }
      }
    }
  })

  it('stays correct when the hand tilts towards the camera', () => {
    expect(classifyPose(view(open, { tilt: 0.7 }))).toBe('open')
    expect(classifyPose(view(fist, { tilt: 0.7 }))).toBe('closed')
  })

  it('reports a half-closed or mixed hand as uncertain', () => {
    expect(classifyPose(hand([0.6, 0.6, 0.6, 0.6]))).toBe('uncertain')
    expect(classifyPose(hand([0.05, 0.05, 1.45, 1.45]))).toBe('uncertain')
    // A half-curled finger next to the index is neither a point nor a fist.
    expect(classifyPose(hand([0.05, 0.6, 1.45, 1.45]))).toBe('uncertain')
  })

  it('recognizes a pointing index finger at any size, rotation and frame shape', () => {
    for (const angle of [0, 0.8, Math.PI / 2, Math.PI, -2.2]) {
      for (const scale of [0.06, 0.15, 0.3]) {
        for (const aspect of [1, 4 / 3, 16 / 9]) {
          expect(classifyPose(view(point, { angle, scale, aspect }), aspect)).toBe('point')
        }
      }
    }
    expect(classifyPose(view(point, { tilt: 0.7 }))).toBe('point')
  })

  it('ignores the thumb when pointing', () => {
    for (const thumb of [{ x: -0.2, y: -1.2 }, { x: 0.1, y: -0.5 }, { x: -1, y: 0 }]) {
      const tucked = point.map((p, i) => i >= 1 && i <= 4 ? { ...thumb, z: 0 } : p)
      expect(classifyPose(tucked)).toBe('point')
    }
  })

  it('does not call another single finger or two fingers a point', () => {
    expect(classifyPose(hand([1.45, 0.05, 1.45, 1.45]))).toBe('uncertain')
    expect(classifyPose(hand([0.05, 0.05, 1.45, 1.45]))).toBe('uncertain')
  })

  it('recognizes silk: index and little finger out, middle and ring curled, at any size and rotation', () => {
    const silk = hand([0.05, 1.45, 1.45, 0.1])
    for (const angle of [0, 0.8, Math.PI / 2, Math.PI, -2.2]) {
      for (const scale of [0.06, 0.15, 0.3]) {
        for (const aspect of [1, 4 / 3, 16 / 9]) {
          expect(classifyPose(view(silk, { angle, scale, aspect }), aspect)).toBe('silk')
        }
      }
    }
    expect(classifyPose(view(silk, { tilt: 0.7 }))).toBe('silk')
    // The thumb does not vote.
    for (const thumb of [{ x: -0.2, y: -1.2 }, { x: 0.1, y: -0.5 }, { x: -1, y: 0 }]) {
      expect(classifyPose(silk.map((p, i) => i >= 1 && i <= 4 ? { ...thumb, z: 0 } : p))).toBe('silk')
    }
  })

  it('keeps silk apart from a fist, a point, an open palm and other mixed shapes', () => {
    expect(classifyPose(open)).toBe('open')
    expect(classifyPose(fist)).toBe('closed')
    expect(classifyPose(point)).toBe('point')
    // Little finger alone, index and middle, middle and ring, or one half-curled finger are not silk.
    for (const curl of [[1.45, 1.45, 1.45, 0.1], [0.05, 0.05, 1.45, 1.45], [1.45, 0.05, 0.05, 1.45],
      [0.05, 0.6, 1.45, 0.1], [0.05, 1.45, 0.6, 0.1], [0.05, 1.45, 1.45, 0.6], [0.05, 0.05, 1.45, 0.1]]) {
      expect(classifyPose(hand(curl))).toBe('uncertain')
    }
  })

  it('reports missing, invalid or collapsed landmarks as uncertain', () => {
    expect(classifyPose([])).toBe('uncertain')
    expect(classifyPose(open.map((p, i) => i === 8 ? { x: NaN, y: 0 } : p))).toBe('uncertain')
    expect(classifyPose(open.map(() => ({ x: 0.5, y: 0.5, z: 0 })))).toBe('uncertain')
  })
})

describe('createGrip', () => {
  function run(grip: ReturnType<typeof createGrip>, poses: (Parameters<typeof grip.sample>[0])[], start = 0, step = 40) {
    return poses.map((pose, i) => grip.sample(pose, start + i * step))
  }

  it('needs a stable open hand before a stable fist grips, then a stable open hand releases', () => {
    const grip = createGrip()
    expect(run(grip, ['open', 'open', 'open', 'open'])).toEqual([null, null, null, null])
    expect(grip.stable()).toBe('open')
    expect(run(grip, ['closed', 'closed', 'closed', 'closed'], 200)).toEqual([null, null, null, 'grip'])
    expect(run(grip, ['closed', 'closed'], 400)).toEqual([null, null])
    expect(run(grip, ['open', 'open', 'open', 'open'], 500)).toEqual([null, null, null, 'release'])
  })

  it('never grips from a fist that was never seen open', () => {
    const grip = createGrip()
    expect(run(grip, Array(10).fill('closed'))).not.toContain('grip')
    expect(grip.stable()).toBe('closed')
  })

  it('ignores flicker and uncertain frames without changing the stable pose', () => {
    const grip = createGrip()
    run(grip, ['open', 'open', 'open', 'open'])
    expect(run(grip, ['closed', 'uncertain', 'closed', 'open', 'closed', undefined], 200)).not.toContain('grip')
    expect(run(grip, Array(8).fill('uncertain'), 500)).toEqual(Array(8).fill(null))
    expect(grip.stable()).toBe('open')
  })

  it('requires both enough samples and enough time', () => {
    const grip = createGrip()
    run(grip, ['open', 'open', 'open', 'open'])
    // Three fast samples inside 120 ms are not yet stable.
    expect(run(grip, ['closed', 'closed', 'closed'], 200, 10)).toEqual([null, null, null])
    expect(grip.sample('closed', 330)).toBe('grip')
  })

  it('after a reset while carrying assumes a fist but waits for confirmation', () => {
    const grip = createGrip()
    run(grip, ['open', 'open', 'open', 'open', 'closed', 'closed', 'closed', 'closed'])
    grip.reset('closed')
    expect(grip.confirmed()).toBe(false)
    expect(run(grip, ['closed', 'closed', 'closed', 'closed'], 1000)).toEqual([null, null, null, null])
    expect(grip.confirmed()).toBe(true)
    grip.reset('closed')
    expect(run(grip, ['open', 'open', 'open', 'open'], 2000)).toEqual([null, null, null, 'release'])
  })

  it('treats a pointing finger like an uncertain frame: no grip, no release, no new stable pose', () => {
    const grip = createGrip()
    run(grip, ['open', 'open', 'open', 'open'])
    expect(run(grip, Array(6).fill('point'), 200)).toEqual(Array(6).fill(null))
    expect(grip.stable()).toBe('open')
    run(grip, ['closed', 'closed', 'closed', 'closed'], 500)
    expect(run(grip, Array(6).fill('point'), 700)).toEqual(Array(6).fill(null))
    expect(grip.stable()).toBe('closed')
  })

  it('after a plain reset needs a fresh open hand before gripping', () => {
    const grip = createGrip()
    run(grip, ['open', 'open', 'open', 'open'])
    grip.reset()
    expect(grip.stable()).toBe(null)
    expect(run(grip, Array(6).fill('closed'), 1000)).not.toContain('grip')
  })
})

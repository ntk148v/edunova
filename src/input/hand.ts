import type { Controls } from '../runtime/contract'
import type { Camera, Palm, Stage } from '../vision/camera'
import { createDwell, HOLD_MS, mirror, PAUSE_GAP_MS, type Frame } from './dwell'
import { createGrip } from './grip'
import { toScene } from './pointer'

/** 'grip': open palm aims, a fist picks up, opening drops. 'dwell': hold still on everything. */
export type GrabMode = 'grip' | 'dwell'

/** Cursor shape. Without one the cursor is the plain dwell ring. */
export type Look = 'open' | 'closed' | 'lost'

export interface HandPort {
  controls(): Controls | null
  drawProgress(point: Palm | null, progress: number, look?: Look): void
  state(value: 'seeking' | 'tracking' | 'paused'): void
  ready(pause: () => void): void
  starting(stage: Stage): void
  error(error?: unknown): void
  sound?(id: 'pick' | 'drop'): void
}

/** A zero-hand gap up to this long only freezes play. The hand must come back nearby. */
export const LOSS_GRACE_MS = 400
// Grip mode maps the inner part of the camera frame to the screen, so a whole hand stays in view at the edges.
const MARGIN = 0.1

export function connectHand(camera: Camera, port: HandPort, mode: GrabMode = 'dwell'): () => void {
  const dwell = createDwell(HOLD_MS)
  const grip = createGrip()
  const margin = mode === 'grip' ? MARGIN : 0
  let stopped = false
  let waitForLeave = false
  let first = true
  let tracking = false
  let firedAt: Palm | null = null
  let lastMs = 0
  let last: Palm | null = null
  let lost: number | null = null
  // Carrying through a brief loss: an open hand on return cancels, it never drops.
  let recheck = false
  let timeout: number

  function pause() {
    dwell.resume()
    grip.reset()
    firedAt = null
    lost = null
    recheck = false
    port.drawProgress(null, 0)
    port.controls()?.hover?.(null)
    if (!tracking) return
    tracking = false
    port.controls()?.dispatch({ kind: 'pause' })
    port.state('paused')
  }

  // A stalled decoder may never deliver another sample to the dwell tracker.
  function watch() {
    clearTimeout(timeout)
    timeout = window.setTimeout(() => port.error(first ? { stage: 'frame' } : undefined), 3000)
  }

  function frame(palms: Palm[]) {
    watch()
    if (first) {
      first = false
      port.ready(() => {
        // A parent pressing pause while a hand is already centered must
        // not restart the turn until the previous player moves away.
        waitForLeave = true
        pause()
      })
      port.state('seeking')
    }
    const ms = performance.now()
    const gap = ms - lastMs
    lastMs = ms
    if (tracking && gap > PAUSE_GAP_MS) return pause()
    if (tracking && !palms.length && last) {
      lost ??= ms
      if (ms - lost > LOSS_GRACE_MS) return pause()
      // Freeze: no progress, no grab or drop, and no time credited across the gap.
      dwell.freeze()
      const controls = port.controls()
      if (controls?.isHolding()) recheck = true
      grip.reset(controls?.isHolding() ? 'closed' : undefined)
      controls?.hover?.(null)
      port.drawProgress(last, 0, 'lost')
      return
    }
    const palm = palms.length === 1 ? palms[0] : null
    if (!palm) {
      if (!palms.length) waitForLeave = false
      return pause()
    }
    const scale = (v: number) => Math.min(1, Math.max(0, (v - margin) / (1 - 2 * margin)))
    const x = scale(mirror(palm.x)) * window.innerWidth
    const y = scale(palm.y) * window.innerHeight
    const point = { x, y }
    if (lost !== null) {
      const since = lost
      lost = null
      // A hand that comes back elsewhere may be another child: take turns again from the center.
      // An empty hand keeps moving through a short loss. A carried item allows only a small shift.
      const near = Math.min(innerWidth, innerHeight) * (port.controls()?.isHolding() ? 0.12 : 0.28)
      if (ms - since > LOSS_GRACE_MS || Math.hypot(x - last!.x, y - last!.y) > near) {
        return pause()
      }
    }
    last = point
    const edge = mode === 'grip' ? grip.sample(palm.pose, ms) : null
    const controls = port.controls()
    const hit = document.elementFromPoint(x, y)
    const button = hit?.closest<HTMLButtonElement>('button[data-hand]')
    let target: string | null = null
    let dropPoint: Frame['dropPoint']
    let kind: Frame['kind'] = 'select'
    if (!tracking) {
      if (Math.hypot(x - innerWidth / 2, y - innerHeight / 2) <= Math.min(innerWidth, innerHeight) * 0.12) {
        if (!waitForLeave) target = 'center'
      } else waitForLeave = false
    } else if (button) {
      target = button.dataset.hand!
    } else if (controls && hit instanceof HTMLCanvasElement) {
      const scene = toScene(x, y, hit.getBoundingClientRect())
      target = controls.hitTest(...scene)
      if (controls.isHolding()) {
        dropPoint = scene
        // Until the hand shape is known again after a loss, the item stays where it was.
        if (mode === 'dwell' || grip.confirmed()) controls.preview(...scene)
        kind = 'drop'
      } else if (target && controls.isGrabbable?.(target)) kind = 'grab'
    }

    let look: Look | undefined
    if (mode === 'grip' && tracking) {
      const holding = controls?.isHolding() ?? false
      if (holding && recheck && grip.confirmed()) {
        recheck = false
        if (grip.stable() === 'open') {
          controls!.dispatch({ kind: 'cancel', gentle: true })
          port.sound?.('drop')
        }
      } else if (holding && edge === 'release') {
        if (kind === 'drop' && target) controls!.dispatch({ kind: 'drop', target })
        else controls!.dispatch({ kind: 'cancel', gentle: true })
        port.sound?.('drop')
      } else if (!holding && edge === 'grip' && kind === 'grab' && target) {
        controls!.dispatch({ kind: 'grab', target })
        if (controls!.isHolding()) port.sound?.('pick')
      }
      controls?.hover?.(!controls.isHolding() && kind === 'grab' ? target : null)
      look = controls?.isHolding() || grip.stable() === 'closed' ? 'closed' : 'open'
      // Picking up and dropping belong to the hand shape. The dwell only selects.
      if (kind !== 'select') target = null
    }

    // A fast movement between distant targets can skip the empty region
    // between them. A stationary grab changing to a basket hit cannot.
    if (firedAt && Math.hypot(x - firedAt.x, y - firedAt.y) > innerWidth * 0.08) target = null
    if (!target) firedAt = null
    const [action] = dwell.sample({ ms, hands: 1, target, kind, dropPoint })
    if (action?.kind === 'pause') return pause()
    port.drawProgress(point, dwell.progress(), look)
    if (!action) return
    firedAt = point
    if (!tracking) {
      tracking = true
      port.state('tracking')
    } else if (button) button.click()
    else controls?.dispatch(action)
  }

  window.addEventListener('resize', pause)
  void camera.start(frame, port.error, port.starting).then(() => {
    if (!stopped && first) watch()
  }, port.error)
  return () => {
    stopped = true
    window.removeEventListener('resize', pause)
    clearTimeout(timeout)
    camera.stop()
    port.drawProgress(null, 0)
    const controls = port.controls()
    controls?.hover?.(null)
    if (tracking || controls?.isHolding()) controls?.dispatch({ kind: 'pause' })
    tracking = false
  }
}

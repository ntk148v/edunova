import type { Controls } from '../runtime/contract'
import type { Camera, Palm, Stage } from '../vision/camera'
import { createDwell, HOLD_MS, mirror, PAUSE_GAP_MS } from './dwell'
import { createGrip } from './grip'
import { toScene } from './pointer'
import { createSilk } from './silk'
import { createSmooth } from './smooth'
import { createTap } from './tap'

/** Cursor shape. Without one the cursor is the plain dwell ring used before play starts. */
export type Look = 'open' | 'closed' | 'point' | 'silk' | 'lost'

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
/** A pointing aim survives uncertain frames this long. Uncertain frames never pop. */
export const POINT_AIM_MS = 150
/** Right after centering, a fingertip still on the center cannot pop for this long. */
export const CENTER_GUARD_MS = 250
// The inner part of the camera frame maps to the screen, so a whole hand stays in view at the edges.
const MARGIN = 0.1

/**
 * An open palm aims, a fist picks up and opening the hand drops. Holding still
 * selects only the center, buttons and non-item targets such as the bell.
 * In a scene with `isTappable`, the index fingertip pops a target at once.
 */
export function connectHand(camera: Camera, port: HandPort): () => void {
  const dwell = createDwell(HOLD_MS)
  const grip = createGrip()
  const tap = createTap()
  const silk = createSilk()
  // The controls the silk state belongs to. Other controls start from nothing.
  let silkFor: Controls | null = null
  // Eases out fine jitter of the aim. It never eases across a loss, a pause or a change of aim source.
  const smooth = createSmooth()
  let aimTip = false
  let stopped = false
  let waitForLeave = false
  let first = true
  let tracking = false
  let firedAt: (Palm & { target: string | null }) | null = null
  let lastMs = 0
  let last: Palm | null = null
  // Where the cursor was drawn: the fingertip while pointing, else the palm.
  let shown: Palm | null = null
  // Last frame with a pointing finger, while the aim still follows the fingertip.
  let pointedAt: number | null = null
  // The board, so fingertip travel counts also outside it.
  let board: HTMLCanvasElement | null = null
  let lost: number | null = null
  // Carrying through a brief loss: an open hand on return cancels, it never drops.
  let recheck = false
  // When play began from the center, until the fingertip leaves it or the guard ends.
  let centeredAt: number | null = null
  let timeout: number

  function nearCenter(x: number, y: number) {
    return Math.hypot(x - innerWidth / 2, y - innerHeight / 2) <= Math.min(innerWidth, innerHeight) * 0.12
  }

  function pause(reason?: 'lost') {
    dwell.resume()
    grip.reset()
    tap.reset()
    silk.reset()
    smooth.reset()
    pointedAt = null
    firedAt = null
    lost = null
    recheck = false
    centeredAt = null
    port.drawProgress(null, 0)
    port.controls()?.hover?.(null)
    if (!tracking) return
    tracking = false
    port.controls()?.dispatch(reason ? { kind: 'pause', reason } : { kind: 'pause' })
    port.state('paused')
  }

  const resized = () => pause()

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
      if (ms - lost > LOSS_GRACE_MS) return pause('lost')
      // Freeze: no progress, no grab or drop, and no time credited across the gap.
      dwell.freeze()
      tap.interrupt()
      silk.reset()
      smooth.reset()
      pointedAt = null
      const controls = port.controls()
      if (controls?.isHolding()) recheck = true
      grip.reset(controls?.isHolding() ? 'closed' : undefined)
      controls?.hover?.(null)
      port.drawProgress(shown ?? last, 0, 'lost')
      return
    }
    const palm = palms.length === 1 ? palms[0] : null
    if (!palm) {
      if (!palms.length) waitForLeave = false
      return pause()
    }
    const scale = (v: number) => Math.min(1, Math.max(0, (v - MARGIN) / (1 - 2 * MARGIN)))
    const place = (p: { x: number; y: number }) => ({ x: scale(mirror(p.x)) * innerWidth, y: scale(p.y) * innerHeight })
    const point = place(palm)
    const { x, y } = point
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
    const edge = grip.sample(palm.pose, ms)
    const controls = port.controls()
    // Only a scene that opts in follows the fingertip, and only during play with empty hands.
    const tipped = tracking && palm.tip !== undefined && controls?.isTappable !== undefined && !controls.isHolding()
    const pointing = tipped && palm.pose === 'point'
    // A brief uncertain frame keeps the fingertip aim. An open hand or a fist aims with the palm at once.
    const unclear = palm.pose === 'uncertain' || (palm.pose === 'silk' && !controls?.isSilkTarget)
    if (pointing) pointedAt = ms
    else if (!tipped || !unclear || pointedAt === null || ms - pointedAt > POINT_AIM_MS) pointedAt = null
    if ((pointedAt !== null) !== aimTip) {
      aimTip = pointedAt !== null
      smooth.reset()
    }
    const aim = smooth.sample(aimTip ? place(palm.tip!) : point, ms, Math.min(innerWidth, innerHeight))
    shown = aim
    const hit = document.elementFromPoint(aim.x, aim.y)
    const button = hit?.closest<HTMLButtonElement>('button[data-hand]')
    let target: string | null = null
    let silkTarget: string | null = null
    let scene: [number, number] | null = null
    let kind: 'select' | 'grab' | 'drop' = 'select'
    if (!tracking) {
      if (nearCenter(x, y)) {
        if (!waitForLeave) target = 'center'
      } else waitForLeave = false
    } else if (button) {
      target = button.dataset.hand!
    } else if (controls && hit instanceof HTMLCanvasElement) {
      board = hit
      scene = toScene(aim.x, aim.y, hit.getBoundingClientRect())
      target = controls.hitTest(...scene)
      if (controls.isHolding()) {
        // Until the hand shape is known again after a loss, the item stays where it was.
        if (grip.confirmed()) controls.preview(...scene)
        kind = 'drop'
      } else if (target && controls.isGrabbable?.(target)) kind = 'grab'
      else if (target && controls.isSilkTarget?.(target)) silkTarget = target
    }

    // Actual fingertip in the scene, in any hand shape and off the board, so a pop rearms only on real travel.
    const tip = tipped && board?.isConnected ? place(palm.tip!) : null
    const tipAt = tip ? toScene(tip.x, tip.y, board!.getBoundingClientRect()) : null

    // A finger that already points at the center as play begins must not tap there at once.
    if (centeredAt !== null) {
      const t = palm.tip && place(palm.tip)
      if (ms - centeredAt >= CENTER_GUARD_MS || (t && !nearCenter(t.x, t.y))) centeredAt = null
    }

    let look: Look | undefined
    if (tracking) {
      // New controls never inherit an armed target, and the old ones lose their lock.
      if (controls !== silkFor) {
        if (silk.armed() !== null) silkFor?.hover?.(null)
        silk.reset()
        silkFor = controls
      }
      const step = silk.sample(palm.pose, silkTarget, ms)
      if (step.fire !== null) controls!.dispatch({ kind: 'select', target: step.fire })
      const tappable = silkTarget === null && target !== null && !controls?.isHolding() && controls?.isTappable?.(target) === true
      const popped = tap.sample(pointing, pointing && tappable && centeredAt === null ? target : null, tipAt, ms)
      if (popped) controls!.dispatch({ kind: 'select', target: popped })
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
      controls?.hover?.((!controls.isHolding() && kind === 'grab' ? target : null) ?? step.armed)
      // Pointing never holds, so it wins over a fist that was stable before it.
      look = pointedAt !== null ? 'point' : controls?.isHolding() || grip.stable() === 'closed' ? 'closed' : 'open'
      if (controls?.isSilkTarget && palm.pose === 'silk') look = 'silk'
      // Picking up, dropping and popping belong to the hand shape. The dwell only selects.
      if (kind !== 'select' || tappable || silkTarget !== null) target = null
    }

    // A fast movement between distant targets can skip the empty region
    // between them. A stationary grab changing to a basket hit cannot.
    const sameControl = controls?.requireDwellExit && target === firedAt?.target
    if (firedAt && !sameControl && Math.hypot(aim.x - firedAt.x, aim.y - firedAt.y) > innerWidth * 0.08) target = null
    if (!target) firedAt = null
    const [action] = dwell.sample({ ms, hands: 1, target })
    if (action?.kind === 'pause') return pause()
    port.drawProgress(aim, dwell.progress(), look)
    if (!action) return
    firedAt = { ...aim, target }
    if (!tracking) {
      tracking = true
      centeredAt = ms
      port.state('tracking')
    } else if (button) button.click()
    else controls?.dispatch(action)
  }

  window.addEventListener('resize', resized)
  void camera.start(frame, port.error, port.starting).then(() => {
    if (!stopped && first) watch()
  }, port.error)
  return () => {
    stopped = true
    window.removeEventListener('resize', resized)
    clearTimeout(timeout)
    camera.stop()
    port.drawProgress(null, 0)
    const controls = port.controls()
    silk.reset()
    controls?.hover?.(null)
    if (tracking || controls?.isHolding()) controls?.dispatch({ kind: 'pause' })
    tracking = false
  }
}

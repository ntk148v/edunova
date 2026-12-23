import type { Controls } from '../runtime/contract'
import type { Camera, Palm, Stage } from '../vision/camera'
import { createDwell, HOLD_MS, mirror, type Frame } from './dwell'
import { toScene } from './pointer'

export interface HandPort {
  controls(): Controls | null
  drawProgress(point: Palm | null, progress: number): void
  state(value: 'seeking' | 'tracking' | 'paused'): void
  ready(pause: () => void): void
  starting(stage: Stage): void
  error(error?: unknown): void
}

export function connectHand(camera: Camera, port: HandPort): () => void {
  const dwell = createDwell(HOLD_MS)
  let stopped = false
  let waitForLeave = false
  let first = true
  let tracking = false
  let firedAt: Palm | null = null
  let timeout: number

  function pause() {
    dwell.resume()
    firedAt = null
    port.drawProgress(null, 0)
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
    const palm = palms.length === 1 ? palms[0] : null
    if (!palm) {
      if (!palms.length) waitForLeave = false
      return pause()
    }
    const x = mirror(palm.x) * window.innerWidth
    const y = palm.y * window.innerHeight
    const point = { x, y }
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
        controls.preview(...scene)
        kind = 'drop'
      } else if (target && controls.isGrabbable?.(target)) kind = 'grab'
    }

    // A fast movement between distant targets can skip the empty region
    // between them. A stationary grab changing to a basket hit cannot.
    if (firedAt && Math.hypot(x - firedAt.x, y - firedAt.y) > innerWidth * 0.08) target = null
    if (!target) firedAt = null
    const [action] = dwell.sample({ ms, hands: 1, target, kind, dropPoint })
    if (action?.kind === 'pause') return pause()
    port.drawProgress(point, dwell.progress())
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
    if (tracking || controls?.isHolding()) controls?.dispatch({ kind: 'pause' })
    tracking = false
  }
}

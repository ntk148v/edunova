import { toScene } from './pointer'

export interface TinyTargets {
  hitTest(x: number, y: number): string | null
  tap(target: string): void
}

/**
 * Every finger counts at once on press. A palm or several fingers on one target within the
 * cooldown answer once, and a second finger never cancels the first.
 */
export function createTouchRouter(targets: TinyTargets, now: () => number = () => performance.now(), cooldown = 600) {
  const last = new Map<string, number>()
  return (x: number, y: number) => {
    const target = targets.hitTest(x, y)
    if (!target) return
    const at = now()
    const before = last.get(target)
    if (before !== undefined && at - before < cooldown) return
    last.set(target, at)
    targets.tap(target)
  }
}

/** Attach toddler touch to a game canvas. Returns a function that detaches it. */
export function connectTouches(canvas: HTMLCanvasElement, targets: TinyTargets): () => void {
  const controller = new AbortController()
  const { signal } = controller
  let taps = 0
  const route = createTouchRouter({
    hitTest: (x, y) => targets.hitTest(x, y),
    tap: target => {
      taps += 1
      canvas.dataset.taps = String(taps)
      canvas.dataset.lastTap = target
      targets.tap(target)
    },
  })
  canvas.style.touchAction = 'none'
  canvas.addEventListener('pointerdown', e => {
    e.preventDefault()
    const [x, y] = toScene(e.clientX, e.clientY, canvas.getBoundingClientRect())
    route(x, y)
  }, { signal })
  canvas.addEventListener('contextmenu', e => e.preventDefault(), { signal })
  return () => controller.abort()
}

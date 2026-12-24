import type { Controls } from '../runtime/contract'

export function toScene(x: number, y: number, rect: DOMRect): [number, number] {
  return [(x - rect.left) * 1200 / rect.width, (y - rect.top) * 720 / rect.height]
}

/** Pointer capture keeps an outside release from becoming a tap on re-entry. */
export function connectPointer(canvas: HTMLCanvasElement, controls: Controls) {
  const listeners = new AbortController()
  const { signal } = listeners
  let active: { id: number; x: number; y: number; target: string | null; grabbed: boolean; moved: boolean } | null = null

  // A short press previews the route on touch. Mouse hover does the same without firing.
  function aim(target: string | null) {
    if (controls.isSilkTarget) controls.hover?.(target && controls.isSilkTarget(target) ? target : null)
  }

  function cancel() {
    aim(null)
    active = null
    if (controls.isHolding()) controls.dispatch({ kind: 'cancel' })
  }

  function position(e: PointerEvent) {
    return toScene(e.clientX, e.clientY, canvas.getBoundingClientRect())
  }

  // A last tap can put Replay under the same finger before the browser synthesizes a click.
  if (controls.isSilkTarget) {
    canvas.addEventListener('touchend', e => e.preventDefault(), { passive: false, signal })
  }

  canvas.addEventListener('pointerdown', e => {
    if (!e.isPrimary || active) return cancel()
    if (e.button !== 0) return
    const [x, y] = position(e)
    const target = controls.hitTest(x, y)
    aim(target)
    const grabbed = target !== null && controls.isGrabbable?.(target) === true
    if (grabbed && target) controls.dispatch({ kind: 'grab', target })
    active = { id: e.pointerId, x, y, target, grabbed, moved: false }
    canvas.setPointerCapture(e.pointerId)
  }, { signal })

  canvas.addEventListener('pointermove', e => {
    const [x, y] = position(e)
    if (!active) {
      const target = controls.hitTest(x, y)
      aim(target)
      canvas.style.cursor = target ? 'pointer' : 'default'
      return
    }
    if (e.pointerId !== active.id) return
    if (x < 0 || x > 1200 || y < 0 || y > 720) return cancel()
    if (Math.hypot(x - active.x, y - active.y) > 16) active.moved = true
    if (active.moved && controls.isHolding()) controls.preview(x, y)
  }, { signal })

  canvas.addEventListener('pointerup', e => {
    if (e.pointerId !== active?.id) return
    const { grabbed, moved, target: pressed, x, y } = active
    active = null
    const [endX, endY] = position(e)
    if (grabbed && !moved && Math.hypot(endX - x, endY - y) <= 16) return
    const target = controls.hitTest(endX, endY)
    aim(null)
    if (!target) return cancel()
    if (controls.isHolding()) {
      // A second tap has no pointermove. Free placement needs the final coordinates.
      controls.preview(endX, endY)
      controls.dispatch({ kind: 'drop', target })
    } else if (pressed === target) controls.dispatch({ kind: 'select', target })
  }, { signal })

  canvas.addEventListener('pointerleave', () => aim(null), { signal })
  canvas.addEventListener('pointercancel', cancel, { signal })
  canvas.addEventListener('lostpointercapture', e => {
    if (e.pointerId === active?.id) cancel()
  }, { signal })
  window.addEventListener('pointerdown', e => {
    if (!e.isPrimary) cancel()
  }, { capture: true, signal })
  for (const event of ['resize', 'orientationchange', 'blur']) {
    window.addEventListener(event, cancel, { signal })
  }
  document.addEventListener('visibilitychange', cancel, { signal })
  return () => listeners.abort()
}

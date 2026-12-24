import Phaser from 'phaser'

/**
 * Keep the logical board and all hit targets in world units. Phaser 3 Canvas
 * needs both a larger drawing buffer and a matching camera zoom to draw detail.
 * Only the four games with portrait layouts supply a layout callback.
 */
export function fitBoard(scene: Phaser.Scene, layout?: (tall: boolean) => void) {
  const canvas = scene.game.canvas
  const frame = canvas.parentElement!
  const portrait = layout && matchMedia('(max-aspect-ratio: 9/10)')
  let tall: boolean | undefined

  const resize = () => {
    const next = portrait?.matches ?? false
    const height = next ? 1500 : 720
    const requested = frame.getBoundingClientRect().width * window.devicePixelRatio
    // A multiple of 20 keeps both 5:3 and 4:5 exact. Cap at 2× and 4 MP.
    const limit = Math.min(2400, Math.sqrt(4_000_000 * 1200 / height))
    const width = Math.max(1200, Math.min(Math.floor(limit / 20), Math.ceil(requested / 20)) * 20)
    const pixelHeight = width * height / 1200
    if (canvas.width !== width || canvas.height !== pixelHeight) {
      scene.scale.resize(width, pixelHeight)
      scene.cameras.main.setOrigin(0, 0).setZoom(width / 1200)
    }
    // Device scaling alone must never restart a round or cancel an animation.
    if (next !== tall) {
      tall = next
      layout?.(next)
    }
  }

  // Changing the bitmap clears it. Make that change immediately before Phaser
  // draws the next frame, never between a completed render and browser paint.
  const beforeDraw = Phaser.Scenes.Events.PRE_UPDATE
  const schedule = () => {
    scene.events.off(beforeDraw, resize)
    scene.events.once(beforeDraw, resize)
  }
  const observer = new ResizeObserver(schedule)
  observer.observe(frame)
  window.addEventListener('resize', schedule)
  portrait?.addEventListener('change', schedule)
  const detach = () => {
    observer.disconnect()
    scene.events.off(beforeDraw, resize)
    window.removeEventListener('resize', schedule)
    portrait?.removeEventListener('change', schedule)
  }
  scene.events.once(Phaser.Scenes.Events.DESTROY, detach)
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, detach)
  resize()
}

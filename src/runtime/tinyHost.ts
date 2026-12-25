import type { Game as PhaserGame } from 'phaser'
import type { Habitat } from '../content/habitats'
import { connectTouches } from '../input/touches'
import type { TinyGame, TinyPort } from './tiny'

/** Mount a toddler scene like `mount` in host.ts, with multi-finger touch instead of the pointer. */
export function mountTiny(el: HTMLElement, game: TinyGame, habitat: Habitat, port: TinyPort): () => void {
  let disposed = false
  let instance: PhaserGame | undefined
  let detach: (() => void) | undefined

  async function boot() {
    const [{ default: Phaser }, factory] = await Promise.all([import('phaser'), game.load()])
    if (disposed) return
    const scene = factory({
      cue: (id, ended, started) => {
        if (disposed) return
        port.cue(id, ended && (() => { if (!disposed) ended() }), started && (() => { if (!disposed) started() }))
      },
      speaking: () => !disposed && port.speaking(),
      tap: () => { if (!disposed) port.tap() },
      ready(targets) {
        if (disposed) return
        detach?.()
        detach = connectTouches(scene.game.canvas, targets)
        port.ready(targets)
      },
      onError: () => { if (!disposed) port.onError() },
    }, habitat)
    instance = new Phaser.Game({
      type: Phaser.CANVAS,
      parent: el,
      width: 1200, height: 720,
      scene,
      backgroundColor: '#fff2d5',
      banner: false,
      audio: { noAudio: true },
      input: { keyboard: false, mouse: false, touch: false, gamepad: false },
    })
    const { canvas } = instance
    canvas.style.cssText = 'display:block;width:100%;height:auto;touch-action:none'
    canvas.setAttribute('aria-label', game.title)
  }

  void boot().catch(() => { if (!disposed) port.onError() })
  return () => {
    disposed = true
    detach?.()
    instance?.destroy(true)
  }
}

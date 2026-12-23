import type { Game as PhaserGame } from 'phaser'
import { connectPointer } from '../input/pointer'
import type { Game, SessionPort } from './contract'

export function mount(el: HTMLElement, game: Game, port: SessionPort): () => void {
  let disposed = false
  let instance: PhaserGame | undefined
  let detach: (() => void) | undefined

  async function boot() {
    const [{ default: Phaser }, factory] = await Promise.all([import('phaser'), game.load()])
    if (disposed) return
    const scene = factory({
      ...port,
      onReady(controls) {
        if (disposed) return
        detach?.()
        if (controls) detach = connectPointer(scene.game.canvas, controls)
        port.onReady?.(controls)
      },
      onState: state => { if (!disposed) port.onState?.(state) },
      effect: id => { if (!disposed) port.effect?.(id) },
      note: index => { if (!disposed) port.note?.(index) },
      cue: (id, ended) => { if (!disposed) port.cue?.(id, ended && (() => { if (!disposed) ended() })) },
      onError: () => { if (!disposed) port.onError?.() },
    })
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
    canvas.setAttribute('aria-label', game.title ?? game.id)
  }

  void boot().catch(() => { if (!disposed) port.onError?.() })
  return () => {
    disposed = true
    detach?.()
    port.onReady?.(null)
    instance?.destroy(true)
  }
}

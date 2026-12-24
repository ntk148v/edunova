import Phaser from 'phaser'
import { preloadArt, prepareArt } from './art'
import { returnArrow } from './marks'
import type { Action, Controls, SessionPort } from '../runtime/contract'
import { asset } from '../runtime/registry'

export const paper = 0xfff5df,
  teal = 0x155950,
  gold = 0xffd463,
  bark = 0x824626
export const ink = '#123f3c'
export type Point = { x: number; y: number }
type Target = Point & { id: string; w: number; h: number }

/** One responsive play surface for the three workshops. Input stays in the host's 1200 × 720 space. */
export abstract class Adventure extends Phaser.Scene implements Controls {
  readonly requireDwellExit = true
  protected readonly still = matchMedia('(prefers-reduced-motion: reduce)').matches
  protected tall = false
  protected level = 0
  protected round = 0
  protected done = false
  protected hinted = false
  protected locked = false
  private interrupted = false
  private prompt = 'free'
  private targets: Target[] = []
  private layer!: Phaser.GameObjects.Container
  private background!: Phaser.GameObjects.Image

  constructor(
    protected port: SessionPort,
    private id: string,
    private task: string,
    private skill: string,
  ) {
    super(id)
  }

  preload() {
    preloadArt(this)
    if (this.id !== 'rail') this.load.image('lotus', asset('art/frog/lotus.webp'))
    if (this.id === 'words') {
      this.load.image('leaf', asset('art/frog/leaf.webp'))
      this.load.image('frog', asset('art/frog/frog.webp'))
    }
  }

  create() {
    if (
      !prepareArt(this) ||
      (this.id !== 'rail' && !this.textures.exists('lotus')) ||
      (this.id === 'words' && (!this.textures.exists('leaf') || !this.textures.exists('frog')))
    )
      return this.port.onError?.()
    this.background = this.add.image(600, 360, 'valley')
    this.layer = this.add.container()
    const media = matchMedia('(max-aspect-ratio: 9/10)')
    const resize = (event?: MediaQueryListEvent) => {
      this.cancelMotion()
      this.tall = media.matches
      const height = this.tall ? 1500 : 720
      this.scale.resize(1200, height)
      this.background
        .setY(height / 2)
        .setScale(Math.max(1200 / this.background.width, height / this.background.height))
      this.show(event ? undefined : 'free')
    }
    const canvas = this.game.canvas
    const suppressClick = (e: TouchEvent) => e.preventDefault()
    canvas.addEventListener('touchend', suppressClick, { passive: false })
    media.addEventListener('change', resize)
    const detach = () => {
      media.removeEventListener('change', resize)
      canvas.removeEventListener('touchend', suppressClick)
    }
    this.events.once(Phaser.Scenes.Events.DESTROY, detach)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, detach)
    this.reset()
    resize()
    this.port.onReady?.(this)
  }

  protected abstract reset(): void
  protected abstract select(id: string): void
  protected abstract draw(): void
  protected abstract status(): string
  protected cancelMotion() {}
  isHolding() {
    return false
  }
  preview() {}

  next(level = 1) {
    if (this.level && !this.done) return
    this.cancelMotion()
    this.round = level === this.level ? this.round + 1 : 0
    this.level = level
    this.done = this.hinted = this.interrupted = false
    this.reset()
    this.show(String(level))
  }

  hitTest(x: number, y: number) {
    if (this.done || this.locked) return null
    const py = this.tall ? (y * 1500) / 720 : y
    return this.targets.find((r) => Math.abs(r.x - x) <= r.w / 2 && Math.abs(r.y - py) <= r.h / 2)?.id ?? null
  }

  dispatch(action: Action) {
    if (this.done) return
    if (action.kind === 'pause') {
      this.interrupted = true
      this.cancelMotion()
      this.show()
    } else if (!this.locked && action.kind === 'select' && this.targets.some((t) => t.id === action.target)) {
      this.select(action.target)
    }
  }

  private paint() {
    this.layer.removeAll(true)
    this.targets = []
    this.draw()
  }

  protected show(cue?: string, speak = true) {
    if (cue) this.prompt = cue
    this.paint()
    const key = this.id + '.' + this.prompt
    this.port.onState?.({
      task: this.level ? this.task : 'free',
      skill: this.skill,
      status: this.status(),
      hinted: this.hinted,
      interrupted: this.interrupted,
      done: this.done,
      ...(this.level ? { level: this.level } : {}),
      prompt: key,
    })
    if (cue && speak) this.port.cue?.(key)
  }

  protected finish() {
    this.done = !!this.level
    this.port.effect?.('bell')
    this.show('success')
  }

  protected zone(id: string, x: number, y: number, w: number, h: number) {
    this.targets.push({ id, x, y, w, h })
  }

  protected pen() {
    const g = this.add.graphics()
    this.layer.add(g)
    return g
  }

  protected plate(x: number, y: number, w: number, h: number, color = paper, edge = 0xfffdf2) {
    const g = this.pen()
    const r = Math.min(h / 3, 30)
    g.fillStyle(0x59351c, 0.32).fillRoundedRect(x - w / 2, y - h / 2 + 10, w, h, r)
    g.fillStyle(color).fillRoundedRect(x - w / 2, y - h / 2, w, h, r)
    g.lineStyle(6, edge).strokeRoundedRect(x - w / 2, y - h / 2, w, h, r)
    return g
  }

  protected label(x: number, y: number, text: string, size: number, width: number, color = ink) {
    const obj = this.add
      .text(x, y, text, {
        fontFamily: '"Baloo 2", Nunito, sans-serif',
        fontSize: size,
        fontStyle: 'bold',
        padding: { top: 7, bottom: 6 },
        align: 'center',
        color,
      })
      .setOrigin(0.5)
    obj.setScale(Math.min(1, width / obj.width))
    this.layer.add(obj)
    return obj
  }

  protected art(frame: string, x: number, y: number, size: number) {
    const animal = ['buffalo', 'chick', 'cottage', 'duck', 'jar'].includes(frame)
    const img =
      frame === 'lotus' || frame === 'leaf' || frame === 'frog'
        ? this.add.image(x, y, frame)
        : this.add.image(x, y, animal ? 'playthings' : 'toys', frame)
    img.setScale(size / Math.max(img.width, img.height))
    this.layer.add(img)
    return img
  }

  protected button(id: string, x: number, y: number, title: string, w = 230, enabled = true) {
    const h = this.tall ? 150 : 109
    const back = id === 'undo'
    const g = this.plate(x, y, w, h, back ? paper : gold)
    if (back) returnArrow(g, x - 52, y + 8, teal, 1.13)
    this.label(x + (back ? 31 : 0), y, title, this.tall ? 58 : 48, w - (back ? 92 : 26))
    if (enabled) this.zone(id, x, y, w, h)
    else
      this.pen()
        .fillStyle(paper, 0.64)
        .fillRoundedRect(x - w / 2, y - h / 2, w, h, 28)
  }
}

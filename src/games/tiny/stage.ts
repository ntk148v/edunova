import Phaser from 'phaser'
import type { Act, Habitat, Region } from '../../content/habitats'
import { asset } from '../../runtime/registry'
import type { TinyPort, TinyTargets } from '../../runtime/tiny'
import { fitBoard } from '../boardDisplay'
import { scatter } from './bits'
import { reach } from './moves'

const VALLEY = 'art/common/valley.png'
/** Placeholder colours from theme.css (gold, carrot, accent), only until a habitat has its art. */
const PLACEHOLDER = [0xffd463, 0xf08a4b, 0x2f8a7e]
export const ink = '#123f3c'

export type Figure = Phaser.GameObjects.Container

/** Motion shapes from 0 to 1 and back: each returns to 0 at the end, so an action ends at home. */
const wave = (v: number) => Math.sin(2 * Math.PI * v)
const arc = (v: number) => Math.sin(Math.PI * v)
const out = (v: number) => Math.sin((Math.PI / 2) * Math.min(1, Math.max(0, v)))
/** Two nudges on the turtle's two loud steps (0 and 340 ms of 1200), then a slow drift home from 600 ms. */
const nudges = (v: number) => v < 0.5
  ? 0.5 * out(v / 0.1) + 0.5 * out((v - 0.283) / 0.1)
  : 0.5 + 0.5 * Math.cos(Math.PI * (v - 0.5) / 0.5)

/** A rectangle in scene units, centred on x, y. */
export type Spot = { x: number; y: number; w: number; h: number }
export const inside = (spot: Spot, x: number, y: number) =>
  Math.abs(spot.x - x) <= spot.w / 2 && Math.abs(spot.y - y) <= spot.h / 2

/**
 * The shared toddler stage: the habitat backdrop, figures drawn from the habitat sheet or as
 * placeholders, gentle motion, and a 720 or 1500 high board. Touch stays in the 1200 × 720 app frame.
 */
export abstract class TinyStage extends Phaser.Scene implements TinyTargets {
  protected readonly still = matchMedia('(prefers-reduced-motion: reduce)').matches
  protected tall = false
  private background!: Phaser.GameObjects.Image
  private waits: (() => void)[] = []

  protected abstract readonly intro: string
  protected abstract build(): void
  protected abstract layout(tall: boolean): void
  abstract hitTest(x: number, y: number): string | null
  abstract tap(target: string): void

  constructor(protected port: TinyPort, protected habitat: Habitat, key: string) {
    super(key)
  }

  preload() {
    this.load.image('tiny-backdrop', asset(this.habitat.backdrop ?? VALLEY))
    if (this.habitat.sheet) this.load.image('tiny-sheet', asset(this.habitat.sheet))
  }

  create() {
    if (!this.textures.exists('tiny-backdrop') || (this.habitat.sheet && !this.textures.exists('tiny-sheet'))) {
      return this.port.onError()
    }
    const cancel = () => this.waits.splice(0).forEach(stop => stop())
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, cancel)
    this.events.once(Phaser.Scenes.Events.DESTROY, cancel)
    this.background = this.add.image(600, 360, 'tiny-backdrop')
    this.build()
    fitBoard(this, tall => {
      this.tall = tall
      const height = tall ? 1500 : 720
      this.background
        .setY(height / 2)
        .setScale(Math.max(1200 / this.background.width, height / this.background.height))
      this.layout(tall)
    })
    this.port.ready(this)
    this.port.cue(this.intro)
  }

  /** Keep a cancel function until the scene ends. */
  protected keep(stop: () => void) {
    this.waits.push(stop)
  }

  /** An animal or a hide from the habitat sheet, or a soft placeholder disc with its name. */
  protected figure(item: { id: string; name: string; frame?: Region }, size: number, tint = 0): Figure {
    const box = this.add.container(0, 0)
    if (item.frame && this.textures.exists('tiny-sheet')) {
      const texture = this.textures.get('tiny-sheet')
      if (!texture.has(item.id)) texture.add(item.id, 0, ...item.frame)
      const picture = this.add.image(0, 0, 'tiny-sheet', item.id)
      picture.setScale(size / Math.max(picture.width, picture.height))
      box.add(picture)
    } else {
      box.add(this.add.circle(0, 0, size / 2, PLACEHOLDER[tint % PLACEHOLDER.length]!).setStrokeStyle(6, 0xfff5df))
      box.add(this.add.text(0, 0, item.name, {
        fontFamily: '"Baloo 2", Nunito, sans-serif', fontSize: '40px', color: ink, resolution: 2,
      }).setOrigin(0.5))
    }
    return box
  }

  /** Tall boards have room for larger figures. */
  protected get zoom() {
    return this.tall ? 1.4 : 1
  }

  /** Remember where and how large a figure rests, so repeated motion always returns there. */
  protected place(figure: Figure, x: number, y: number) {
    this.tweens.killTweensOf(figure)
    figure.setPosition(x, y).setScale(this.zoom).setAngle(0).setData('x', x).setData('y', y).setData('s', this.zoom)
  }

  /** Put a figure back at rest after motion was cut short. */
  protected settle(figure: Figure) {
    this.tweens.killTweensOf(figure)
    figure.setPosition(figure.getData('x') as number, figure.getData('y') as number)
      .setScale(figure.getData('s') as number).setAngle(0)
  }

  /** A small hop with a squash. A running act keeps going beside it. Reduced motion: a gentle swell only. */
  protected hop(figure: Figure, height = 60) {
    const y = figure.getData('y') as number
    const s = figure.getData('s') as number
    const act = figure.getData('act') as Phaser.Tweens.Tween | undefined
    if (act?.isPlaying()) {
      for (const tween of this.tweens.getTweensOf(figure)) if (tween !== act) tween.remove()
      figure.setY(y).setScale(s)
    } else {
      this.settle(figure)
    }
    this.burst(figure.x, y + 100 * s)
    if (this.still) {
      this.tweens.add({ targets: figure, scale: s * 1.06, duration: 160, yoyo: true, ease: 'Sine.easeOut' })
      return
    }
    this.tweens.add({
      targets: figure, y: y - height * s, scaleX: s * 0.94, scaleY: s * 1.08,
      duration: 260, yoyo: true, ease: 'Sine.easeOut',
    })
  }

  /** A short rustle for a hide. Reduced motion: a gentle swell only. */
  protected rustle(figure: Figure) {
    this.settle(figure)
    this.burst(figure.x, (figure.getData('y') as number) - 100 * (figure.getData('s') as number))
    if (this.still) {
      this.tweens.add({ targets: figure, scale: (figure.getData('s') as number) * 1.04, duration: 140, yoyo: true })
      return
    }
    this.tweens.add({ targets: figure, angle: { from: -4, to: 4 }, duration: 90, yoyo: true, repeat: 2,
      onComplete: () => figure.setAngle(0) })
  }

  /** An animal's own move with its sound. It changes only x and angle, so a hop can run beside it. */
  protected act(figure: Figure, kind: Act['kind'], id: string) {
    this.game.canvas.dataset.lastAct = id
    const x = figure.getData('x') as number
    const z = figure.getData('s') as number
    // A tween starts from the current x, so an earlier act must end at home first.
    ;(figure.getData('act') as Phaser.Tweens.Tween | undefined)?.remove()
    figure.setX(x).setAngle(0)
    const move = kind === 'sidestep' ? { x: x + reach.sidestep * z, duration: 480, ease: wave }
      : kind === 'nudge' ? { x: x - reach.nudge * z, duration: 1200, ease: nudges }
      : { x: { value: x + reach.glide * z, ease: arc }, angle: { value: -4, ease: wave }, duration: 950 }
    figure.setData('act', this.tweens.add({ targets: figure, ...move }))
  }

  /** The habitat's small effect at a point. Reduced motion: none. */
  protected burst(x: number, y: number) {
    if (this.still) return
    for (const piece of scatter(this.habitat.bits)) {
      const z = this.zoom
      // Bubbles and fluff are round; leaves are tilted ovals; straw is a thin stalk.
      const bit = piece.round || this.habitat.bits === 'leaves'
        ? this.add.ellipse(x, y, piece.w * z, piece.h * z, piece.color, piece.color === 0xffffff ? 0.7 : 0.85).setAngle(piece.angle)
        : this.add.rectangle(x, y, piece.w * z, piece.h * z, piece.color).setAngle(piece.angle)
      if (piece.round && this.habitat.bits === 'bubbles') bit.setStrokeStyle(2, 0xffffff, 0.9)
      bit.setDepth(3)
      this.tweens.add({ targets: bit, x: x + piece.dx * z, y: y + piece.dy * z, angle: piece.angle * 1.6,
        duration: 760, ease: 'Sine.easeOut', onComplete: () => bit.destroy() })
      this.tweens.add({ targets: bit, alpha: 0, delay: 380, duration: 380 })
    }
  }

  /** Speak only when nothing else speaks: a tap during a voice still shows and sounds. */
  protected say(id: string, started?: () => void) {
    if (!this.port.speaking()) this.port.cue(id, undefined, started)
  }
}

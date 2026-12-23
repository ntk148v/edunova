import Phaser from 'phaser'
import type { Action, Controls, SessionPort } from '../../runtime/contract'
import { asset } from '../../runtime/registry'
import { rounds, type Round } from './rounds'
import { move, ring, start } from './rules'

type Point = { x: number; y: number }
type Picture = Phaser.GameObjects.Image
const basket = { x: 132, y: 625 }
const bell = { x: 1068, y: 610 }
const nova = { x: 190, y: 165 }
const frames: Record<string, [number, number, number, number]> = {
  bong: [42, 14, 358, 430], honey: [446, 14, 359, 430], ash: [856, 14, 369, 430],
  nova: [58, 454, 338, 416], carrot: [490, 476, 298, 362], bell: [878, 473, 304, 368],
  plate: [12, 949, 396, 223], basket: [436, 928, 374, 253], mat: [821, 964, 433, 205],
}

class Picnic extends Phaser.Scene implements Controls {
  private board = start('demo')
  private held: number | null = null
  private done = false
  private showing = false
  private hinted = false
  private interrupted = false
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)').matches
  private rabbits: Picture[] = []
  private carrots: Picture[] = []
  private plates: Picture[] = []
  private star!: Picture
  private chime!: Picture
  private focusRing!: Phaser.GameObjects.Ellipse
  private hoverRing!: Phaser.GameObjects.Ellipse
  private shadows!: Phaser.GameObjects.Container
  private effects!: Phaser.GameObjects.Container
  private floating?: Phaser.Tweens.Tween

  constructor(private port: SessionPort) { super('picnic') }

  preload() {
    this.load.image('valley', asset('art/common/valley.png'))
    this.load.image('toys', asset('art/picnic/sheet.png'))
  }

  create() {
    if (!this.textures.exists('toys') || !this.textures.exists('valley')) {
      this.port.onError?.()
      return
    }
    const sheet = this.textures.get('toys')
    for (const [name, region] of Object.entries(frames)) sheet.add(name, 0, ...region)
    this.add.image(600, 360, 'valley').setDisplaySize(1280, 720)
    this.art('mat', { x: 600, y: 557 }, 1120).setDisplaySize(1120, 345)
    this.shadow(basket, 224, 63)
    this.art('basket', basket, 228)
    this.shadow(bell, 146, 82)
    this.chime = this.art('bell', bell, 148)
    this.star = this.art('nova', nova, 168).setDepth(10)
    this.shadows = this.add.container()
    this.effects = this.add.container().setDepth(9)
    this.focusRing = this.add.ellipse(0, 0, 140, 140, 0xfff8bd, 0.44)
      .setStrokeStyle(6, 0xfffef4).setDepth(7).setVisible(false)
    this.hoverRing = this.add.ellipse(0, 0, 132, 156, 0xfff8bd, 0.6)
      .setStrokeStyle(7, 0xffffff).setDepth(2).setVisible(false)
    this.layout()
    this.port.onReady?.(this)
    this.demonstrate()
  }

  private art(name: string, point: Point, width: number) {
    const image = this.add.image(point.x, point.y, 'toys', name)
    return image.setScale(width / image.width)
  }

  private shadow(point: Point, width: number, dy: number) {
    this.add.ellipse(point.x, point.y + dy, width, width * 0.18, 0x5e3b25, 0.20)
  }

  private layout() {
    for (const sprite of [...this.rabbits, ...this.carrots, ...this.plates]) sprite.destroy()
    this.shadows.removeAll(true)
    this.effects.removeAll(true)
    this.tweens.killTweensOf(this.chime)
    this.chime.setAngle(0)
    const { seats, plates } = rounds[this.board.round]
    this.floating?.stop()
    const home = plates === 3 ? { x: 178, y: 108 } : nova
    this.star.setPosition(home.x, home.y).setScale((plates === 3 ? 138 : 168) / this.star.width)
    if (!this.still) {
      this.floating = this.tweens.add({ targets: this.star, y: home.y - 12, angle: -7, duration: 1400,
        ease: 'Sine.inOut', yoyo: true, repeat: -1 })
    }
    const size = plates === 1 ? 316 : plates === 2 ? 242 : 224
    this.rabbits = seats.map(({ x, y }, i) => {
      const rabbit = this.art(['bong', 'honey', 'ash'][i]!, {
        x: x * 1200, y: y * 720 - size * 0.64,
      }, size)
      rabbit.setFlipX(x > 0.5)
      this.shadows.add([
        this.add.ellipse(rabbit.x, y * 720 - 30, size * 1.04, size * 0.23, 0x67381e, 0.18),
        this.add.ellipse(rabbit.x, y * 720 + size * 0.155, size * 0.9, size * 0.25, 0x67381e, 0.25),
      ])
      if (!this.still) this.tweens.add({ targets: rabbit, y: rabbit.y - 5,
        duration: 1100 + 125 * i, ease: 'Sine.inOut', yoyo: true, repeat: -1 })
      return rabbit
    })
    this.plates = seats.map(({ x, y }) =>
      this.art('plate', { x: x * 1200, y: y * 720 }, size).setDepth(2))
    this.carrots = this.board.positions.map(() => this.art('carrot', basket, 96))
    this.place()
  }

  private count(at: number) {
    return this.board.positions.filter(position => position === at).length
  }

  /** Recompute committed positions only on release or cancellation. */
  private place() {
    this.held = null
    this.focusRing.setVisible(false)
    this.board.positions.forEach((at, id, all) => {
      const origin = at === 0 ? basket : this.plates[at - 1]!
      const n = this.count(at)
      const rank = all.slice(0, id).filter(p => p === at).length - (n - 1) / 2
      const gap = n < 3 ? 72 : n === 3 ? 62 : 50
      const carrot = this.carrots[id]!
      this.tweens.killTweensOf(carrot)
      carrot.setPosition(origin.x + rank * gap, origin.y - (at ? 4 : 60) + Math.abs(rank) * 5)
        .setDepth(3 + id).setAngle(at ? 8 : -32 + rank * 14)
        .setScale((n > 2 ? 86 : 101) / carrot.width)
    })
  }

  private publish() {
    const { round } = this.board
    const counts = this.plates.map((_, i) => `Đĩa ${i + 1} có ${this.count(i + 1)} củ`)
    const status = this.showing ? 'Nova đang làm mẫu…' :
      [...counts, `Giỏ còn ${this.count(0)} củ`, this.isHolding() ? 'Đang cầm cà rốt' : ''].filter(Boolean).join('. ')
    this.port.onState?.({
      task: round, skill: round === 'share' ? 'equal-sharing' : 'one-to-one',
      status, hinted: this.hinted, interrupted: this.interrupted, done: this.done,
    })
  }

  isGrabbable(target: string) { return target.startsWith('carrot-') }

  hitTest(x: number, y: number) {
    if (this.done || this.showing || x < 0 || y < 0 || x > 1200 || y > 720) return null
    const near = (p: Point, rx: number, ry = rx) => ((x - p.x) / rx) ** 2 + ((y - p.y) / ry) ** 2 <= 1
    if (this.isHolding()) {
      const plate = this.plates.findIndex(p => near(p, p.displayWidth * 0.58, p.displayHeight * 0.73))
      if (plate >= 0) return 'plate-' + (plate + 1)
      if (near(basket, 138, 110)) return 'basket'
      return null
    }
    if (near(this.star, 104, 114)) return 'nova'
    if (near(bell, 96, 113)) return 'bell'
    let distance = Infinity
    let target = null
    this.carrots.forEach((c, i) => {
      const d = Math.hypot(x - c.x, y - c.y)
      if (d < distance && near(c, 62, 76)) {
        distance = d
        target = 'carrot-' + i
      }
    })
    return target
  }

  isHolding() { return this.held !== null }

  hover(target: string | null) {
    const carrot = target && !this.isHolding() ? this.carrots[Number(/^carrot-(\d+)$/.exec(target)?.[1])] : undefined
    this.hoverRing.setVisible(!!carrot)
    if (carrot) this.hoverRing.setPosition(carrot.x, carrot.y)
  }

  preview(x: number, y: number) {
    if (this.held === null) return
    this.carrots[this.held]!.setPosition(x, y)
    this.focusRing.setPosition(x, y)
  }

  dispatch(action: Action) {
    if (this.done) return
    if (action.kind === 'pause') {
      this.interrupted = true
      // Exiting mid-hint must see the interruption before the animation ends.
      if (this.showing) this.publish()
    }
    if (this.showing) return
    if (action.kind === 'cancel' || action.kind === 'pause') {
      const carrot = this.held === null ? undefined : this.carrots[this.held]
      const from = carrot && { x: carrot.x, y: carrot.y }
      this.place()
      // An item put down outside a plate or the basket goes back home gently.
      if (carrot && from && action.kind === 'cancel' && action.gentle && !this.still) {
        this.tweens.add({ targets: carrot, x: carrot.x, y: carrot.y, duration: 320, ease: 'Sine.out' })
        carrot.setPosition(from.x, from.y)
      }
    } else if (action.kind === 'grab' && this.held === null) {
      const id = Number(/^carrot-(\d+)$/.exec(action.target)?.[1])
      const carrot = this.carrots[id]
      if (!carrot) return
      this.held = id
      this.hoverRing.setVisible(false)
      this.tweens.killTweensOf(carrot)
      carrot.setDepth(8).setScale(118 / carrot.width).setAngle(0)
      this.preview(carrot.x, carrot.y - 27)
      this.focusRing.setVisible(true)
    } else if (action.kind === 'drop' && this.held !== null) {
      const at = action.target === 'basket' ? 0 : Number(/^plate-(\d+)$/.exec(action.target)?.[1])
      this.board = move(this.board, this.held, at)
      this.place()
      const { perPlate, plates, carrots } = rounds[this.board.round]
      if (this.board.round !== 'spare' && this.count(0) === carrots - perPlate * plates) {
        this.pulse(bell, 184)
        this.port.cue?.('picnic.bell')
      }
    } else if (action.kind === 'select' && !this.isHolding()) {
      if (action.target === 'nova') return this.demonstrate()
      if (action.target === 'bell') this.invite()
    }
    this.publish()
  }

  private pulse(target: Point, width: number) {
    const circle = this.add.ellipse(target.x, target.y, width, width * 0.72, 0xffdf69, 0.25)
      .setStrokeStyle(7, 0xfff9dd)
    this.effects.add(circle)
    if (this.still) this.time.delayedCall(900, () => circle.destroy())
    else this.tweens.add({ targets: circle, scale: 1.18, alpha: 0, duration: 780,
      repeat: 1, onComplete: () => circle.destroy() })
  }

  private ringBell() {
    this.pulse(bell, 194)
    this.tweens.killTweensOf(this.chime)
    this.chime.setAngle(0)
    if (!this.still) this.tweens.add({ targets: this.chime, angle: -29, duration: 145, yoyo: true, repeat: 2 })
  }

  private invite() {
    this.ringBell()
    this.done = ring(this.board) === 'done'
    if (!this.done) {
      this.port.cue?.('picnic.retry')
      const plate = this.plates.find((_, i) => this.count(i + 1) !== rounds[this.board.round].perPlate)!
      this.pulse(plate, plate.displayWidth)
      const bong = this.rabbits[0]!
      if (!this.still && bong.angle === 0) this.tweens.add({ targets: bong, angle: 28, x: bong.x + 20,
        ease: 'Sine.inOut', duration: 520, hold: 550, yoyo: true })
      return
    }
    this.port.cue?.('picnic.success')
    for (const rabbit of this.rabbits) {
      if (!this.still) this.tweens.add({ targets: rabbit, angle: -8, duration: 250, yoyo: true, repeat: 2 })
      for (const side of [-1, 1]) {
        const sparkle = this.add.star(rabbit.x + side * rabbit.displayWidth / 2, rabbit.y - 65,
          5, 12, 25, 0xffc036).setStrokeStyle(4, 0xfff7d6)
        this.effects.add(sparkle)
        if (!this.still) this.tweens.add({ targets: sparkle, y: sparkle.y - 72, angle: side * 48,
          duration: 950, ease: 'Quad.out', delay: side > 0 ? 140 : 0 })
        this.time.delayedCall(1900, () => sparkle.destroy())
      }
    }
  }

  /** Nova moves only the sprites. The child's board survives both demo and hint. */
  private demonstrate() {
    const { round } = this.board
    const demo = round === 'demo'
    this.showing = true
    if (!demo) this.hinted = true
    this.publish()
    this.port.cue?.(demo ? 'picnic.demo' : 'picnic.hint')
    const goal = rounds[round].perPlate
    const excess = this.plates.findIndex((_, i) => this.count(i + 1) > goal) + 1
    const missing = this.plates.find((_, i) => this.count(i + 1) < goal)
    const carrot = this.carrots[this.board.positions.indexOf(excess)]
    const example = (missing || excess) && carrot
    const destination = missing ?? basket
    const home = { x: this.star.x, y: this.star.y }
    this.floating?.pause()
    const show = (sprite: Picture, to: Point, delay: number, duration: number) => {
      if (this.still) this.time.delayedCall(delay, () => sprite.setPosition(to.x, to.y))
      else this.tweens.add({ targets: sprite, x: to.x, y: to.y, delay, duration, ease: 'Sine.inOut' })
    }
    if (example) {
      carrot.setDepth(8)
      show(this.star, { x: carrot.x + 58, y: carrot.y - 138 }, 0, 670)
      this.pulse(carrot, 143)
      show(this.star, { x: destination.x + 60, y: destination.y - 150 }, 880, 1130)
      show(carrot, { x: destination.x, y: destination.y - 12 }, 880, 1130)
      this.time.delayedCall(1980, () => this.pulse(destination, 218))
    }
    const chime = demo || !example
    if (chime) {
      show(this.star, { x: bell.x - 38, y: bell.y - 162 }, example ? 2220 : 0, 690)
      this.time.delayedCall(example ? 2910 : 690, () => {
        this.port.cue?.('picnic.bell')
        this.ringBell()
      })
    }
    const finish = example ? chime ? 3580 : 2470 : 1350
    show(this.star, home, finish, 480)
    this.time.delayedCall(finish + 500, () => {
      this.place()
      this.showing = false
      this.floating?.resume()
      this.publish()
    })
  }

  next() {
    if (!this.done) return
    const sequence: Record<Round, Round> = { demo: 'pair', pair: 'spare', spare: 'share', share: 'share' }
    this.board = start(this.hinted ? this.board.round : sequence[this.board.round])
    this.done = this.hinted = this.interrupted = false
    this.layout()
    this.port.cue?.('picnic.' + this.board.round)
    this.publish()
  }
}

export const createPicnic = (port: SessionPort) => new Picnic(port)

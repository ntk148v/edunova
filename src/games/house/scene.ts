import Phaser from 'phaser'
import type { Action, Controls, SessionPort } from '../../runtime/contract'
import { asset } from '../../runtime/registry'
import { choose, type Shape } from './rules'

type Point = { x: number; y: number }
type Block = {
  shape: Shape; size: number; scale: number
  body: Phaser.GameObjects.Container; face: Phaser.GameObjects.Image; shadow: Phaser.GameObjects.Ellipse
}

const W = 1200
const H = 720
const home = { x: 840, y: 330 }
const door = { x: 840, y: 460 }
const chimney = { x: 939, y: 150 }
const panes = [{ x: 732, y: 373 }, { x: 948, y: 373 }]
const ink = 0x6b3b22
const [coral, honey, teal, sky, leaf] = [0xe8735a, 0xf2c14e, 0x4fb3a9, 0x6aa7d8, 0x8cc152]
const names: Record<Shape, string> = { circle: 'tròn', square: 'vuông', triangle: 'tam giác' }

const free: [Shape, number, Point][] = [
  ['circle', coral, { x: 120, y: 470 }], ['square', honey, { x: 260, y: 445 }],
  ['triangle', teal, { x: 400, y: 470 }], ['square', sky, { x: 150, y: 600 }],
  ['triangle', coral, { x: 310, y: 610 }], ['circle', leaf, { x: 518, y: 393 }],
]
const slots: Point[] = [{ x: 150, y: 540 }, { x: 320, y: 600 }, { x: 490, y: 500 }]
/** Guided layouts cycle. Square shares the circle's colour; the circle shrinks each time. */
const rounds = [
  { color: coral, other: honey, size: 116, order: [0, 1, 2] },
  { color: teal, other: coral, size: 100, order: [2, 0, 1] },
  { color: honey, other: sky, size: 86, order: [1, 2, 0] },
]

class House extends Phaser.Scene implements Controls {
  private task: 'free' | 'circle' = 'free'
  private round = -1
  private blocks: Block[] = []
  private held: number | null = null
  private from: Point = { x: 0, y: 0 }
  private top = 20
  private radius = 58
  private done = false
  private missed: Shape | null = null
  private interrupted = false
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)').matches
  private building!: Phaser.GameObjects.Image
  private frame!: Phaser.GameObjects.Graphics
  private beacon!: Phaser.GameObjects.Arc
  private glow!: Phaser.GameObjects.Container
  private effects!: Phaser.GameObjects.Container
  private hoverRing!: Phaser.GameObjects.Arc

  constructor(private port: SessionPort) { super('house') }

  preload() {
    this.load.image('valley', asset('art/common/valley.png'))
    this.load.svg('house', asset('art/house/house.svg'), { width: 400, height: 440 })
  }

  create() {
    if (!this.textures.exists('house') || !this.textures.exists('valley')) {
      this.port.onError?.()
      return
    }
    this.add.image(600, 360, 'valley').setDisplaySize(1280, 720)
    this.add.ellipse(home.x, home.y + 212, 430, 56, 0x5e3b25, 0.2)
    this.building = this.add.image(home.x, home.y, 'house').setDepth(1)
    this.frame = this.add.graphics().setDepth(2)
    this.beacon = this.add.circle(door.x, door.y, 80).setStrokeStyle(7, 0xfff3b0, 0.95).setDepth(2)
    this.glow = this.add.container().setDepth(3)
    this.effects = this.add.container().setDepth(200)
    this.hoverRing = this.add.circle(0, 0, 10).setStrokeStyle(7, 0xfff3b0).setVisible(false)
    if (!this.still) this.time.addEvent({ delay: 2600, loop: true, callback: () => this.puff() })
    this.layout()
    this.port.onReady?.(this)
    this.port.cue?.('house.free')
    this.publish()
  }

  /** Wooden block texture: darker side, face, bevel highlight, gloss and grain. */
  private texture(shape: Shape, color: number) {
    const key = `house-${shape}-${color.toString(16)}`
    if (this.textures.exists(key)) return key
    const base = Phaser.Display.Color.IntegerToColor(color)
    const side = base.clone().darken(22).color
    const light = base.clone().lighten(18).color
    const g = this.make.graphics({}, false)
    const [cx, cy, r] = [68, 62, 60]
    const fill = (dy: number) => shape === 'circle' ? g.fillCircle(cx, cy + dy, r)
      : shape === 'square' ? g.fillRoundedRect(cx - r, cy - r + dy, r * 2, r * 2, 16)
      : g.fillTriangle(cx, cy - r + dy, cx + r, cy + r + dy, cx - r, cy + r + dy)
    const stroke = (dy: number) => shape === 'circle' ? g.strokeCircle(cx, cy + dy, r)
      : shape === 'square' ? g.strokeRoundedRect(cx - r, cy - r + dy, r * 2, r * 2, 16)
      : g.strokeTriangle(cx, cy - r + dy, cx + r, cy + r + dy, cx - r, cy + r + dy)
    g.lineStyle(5, ink)
    g.fillStyle(side); fill(9); stroke(9)
    g.fillStyle(color); fill(0); stroke(0)
    g.lineStyle(7, light, 0.95)
    if (shape === 'circle') {
      g.beginPath(); g.arc(cx, cy, r - 12, Math.PI * 1.08, Math.PI * 1.62); g.strokePath()
    } else if (shape === 'square') {
      g.lineBetween(cx - r + 13, cy + r - 32, cx - r + 13, cy - r + 13)
      g.lineBetween(cx - r + 13, cy - r + 13, cx + r - 32, cy - r + 13)
    } else g.lineBetween(cx - r + 22, cy + r - 13, cx - 5, cy - r + 30)
    g.fillStyle(0xffffff, 0.4)
    if (shape === 'circle') g.fillEllipse(cx - 20, cy - 30, 30, 13)
    else if (shape === 'square') g.fillEllipse(cx - 24, cy - 36, 36, 13)
    else g.fillEllipse(cx - 8, cy - 14, 13, 22)
    g.lineStyle(3, side, 0.4)
    if (shape === 'circle') {
      g.beginPath(); g.arc(cx + 6, cy + 6, 30, 0.2, 2.3); g.strokePath()
      g.beginPath(); g.arc(cx + 6, cy + 6, 15, 3.3, 5.7); g.strokePath()
    } else {
      g.lineBetween(cx - 26, cy + 20, cx + 34, cy + 15)
      g.lineBetween(cx - 12, cy + 40, cx + 40, cy + 37)
    }
    g.generateTexture(key, 136, 136)
    g.destroy()
    return key
  }

  private block(shape: Shape, color: number, at: Point, size: number, i: number): Block {
    const scale = size / 120
    const shadow = this.add.ellipse(0, size * 0.55, size * 0.96, size * 0.2, 0x5e3b25, 0.24)
    const face = this.add.image(0, 0, this.texture(shape, color)).setOrigin(0.5, 62 / 136).setScale(scale)
    const body = this.add.container(at.x, at.y, [shadow, face]).setDepth(10 + i)
    if (!this.still) {
      body.setScale(0.6).setAlpha(0)
      this.tweens.add({ targets: body, scale: 1, alpha: 1, duration: 420, delay: 80 * i, ease: 'Back.out' })
    }
    return { shape, size, scale, body, face, shadow }
  }

  private layout() {
    for (const b of this.blocks) {
      this.tweens.killTweensOf(b.body)
      b.body.destroy()
    }
    this.glow.removeAll(true)
    this.effects.removeAll(true)
    this.tweens.killTweensOf([this.beacon, this.building, this.frame])
    this.building.setY(home.y)
    this.frame.setX(0)
    this.held = null
    this.top = 20
    const guided = this.task === 'circle'
    const r = rounds[Math.max(this.round, 0) % rounds.length]!
    const specs: [Shape, number, Point, number][] = guided
      ? ([['circle', r.color], ['square', r.color], ['triangle', r.other]] as const)
        .map(([s, c], i) => [s, c, slots[r.order[i]!]!, r.size])
      : free.map(([s, c, at]) => [s, c, at, 104])
    this.blocks = specs.map(([s, c, at, size], i) => this.block(s, c, at, size, i))
    this.radius = guided ? r.size / 2 + 6 : 58
    this.drawDoor()
    this.beacon.setRadius(this.radius + 22).setVisible(guided).setAlpha(0.8).setScale(1)
    if (guided && !this.still) {
      this.tweens.add({ targets: this.beacon, scale: 1.12, alpha: 0.2, duration: 900,
        ease: 'Sine.inOut', yoyo: true, repeat: -1 })
    }
  }

  private drawDoor() {
    const { x, y } = door
    const R = this.radius
    const g = this.frame.clear()
    g.fillStyle(0x9c5f36).fillCircle(x, y, R + 14)
    g.lineStyle(5, ink).strokeCircle(x, y, R + 14)
    g.lineStyle(5, 0xd59a63, 0.9).beginPath().arc(x, y, R + 8, Math.PI * 1.05, Math.PI * 1.6).strokePath()
    g.fillStyle(0xe2b07a)
    for (const a of [0.25, 0.75, 1.25, 1.75]) {
      g.fillCircle(x + Math.cos(Math.PI * a) * (R + 7), y + Math.sin(Math.PI * a) * (R + 7), 3.5)
    }
    g.fillStyle(0x2f1a0f).fillCircle(x, y, R)
    g.fillStyle(0x5b3622, 0.8).fillCircle(x, y + R * 0.24, R * 0.7)
    g.lineStyle(4, ink).strokeCircle(x, y, R)
  }

  private puff() {
    const smoke = this.add.circle(chimney.x, chimney.y, 13, 0xfffaf0, 0.85).setDepth(0.5)
    this.tweens.add({ targets: smoke, y: chimney.y - 95, x: chimney.x + 26, scale: 2.3, alpha: 0,
      duration: 2600, ease: 'Sine.out', onComplete: () => smoke.destroy() })
  }

  private index(target: string) {
    return Number(/^block-(\d+)$/.exec(target)?.[1])
  }

  private lift(b: Block, up: boolean) {
    b.face.setY(up ? -12 : 0).setScale(b.scale * (up ? 1.08 : 1))
    b.shadow.setScale(up ? 0.8 : 1).setAlpha(up ? 0.6 : 1)
  }

  private publish() {
    const holding = this.held === null ? '' : `Đang cầm khối ${names[this.blocks[this.held]!.shape]}`
    const base = this.task === 'free' ? 'Chơi tự do với các khối gỗ'
      : this.done ? 'Khối tròn đã vừa ô cửa'
      : this.missed ? `Khối ${names[this.missed]} chưa vừa ô cửa` : 'Tìm miếng hình tròn cho ô cửa'
    this.port.onState?.({
      task: this.task, skill: 'shape-matching', status: [base, holding].filter(Boolean).join('. '),
      hinted: false, interrupted: this.interrupted, done: this.done,
    })
  }

  hitTest(x: number, y: number) {
    if (this.done || x < 0 || y < 0 || x > W || y > H) return null
    if (this.held !== null) return Math.hypot(x - door.x, y - door.y) <= this.radius + 30 ? 'door' : 'floor'
    let target: string | null = null
    let depth = -Infinity
    for (const [i, b] of this.blocks.entries()) {
      if (Math.hypot(x - b.body.x, y - b.body.y) <= b.size * 0.6 && b.body.depth > depth) {
        depth = b.body.depth
        target = 'block-' + i
      }
    }
    return target
  }

  isGrabbable(target: string) {
    return !this.done && this.held === null && this.blocks[this.index(target)] !== undefined
  }

  isHolding() { return this.held !== null }

  hover(target: string | null) {
    const b = target && this.held === null && !this.done ? this.blocks[this.index(target)] : undefined
    this.hoverRing.setVisible(!!b)
    if (b) this.hoverRing.setPosition(b.body.x, b.body.y).setRadius(b.size * 0.62).setDepth(b.body.depth + 0.5)
  }

  preview(x: number, y: number) {
    if (this.held !== null) this.blocks[this.held]!.body.setPosition(x, y)
  }

  dispatch(action: Action) {
    if (this.done) return
    if (action.kind === 'pause') this.interrupted = true
    if (action.kind === 'cancel' || action.kind === 'pause') {
      this.release(this.from)
    } else if (action.kind === 'grab' && this.held === null) {
      const i = this.index(action.target)
      const b = this.blocks[i]
      if (!b) return
      this.tweens.killTweensOf(b.body)
      this.held = i
      this.hoverRing.setVisible(false)
      this.from = { x: b.body.x, y: b.body.y }
      b.body.setDepth(100).setScale(1).setAlpha(1)
      this.lift(b, true)
    } else if (action.kind === 'drop' && this.held !== null) {
      const b = this.blocks[this.held]!
      if (action.target === 'door' && this.task === 'circle') this.tryDoor(b)
      else this.release(this.clamp(b))
    }
    this.publish()
  }

  /** Keep blocks on screen and out of the invitation button area (including short landscape screens). */
  private clamp(b: Block): Point {
    const r = b.size / 2
    const x = Phaser.Math.Clamp(b.body.x, r, W - r)
    let y = Phaser.Math.Clamp(b.body.y, r + 40, H - r * 1.3)
    if (this.task === 'free' && x + r > 365 && x - r < 835) y = Math.min(y, 500 - r * 1.3)
    return { x, y }
  }

  private release(to: Point) {
    if (this.held === null) return
    const b = this.blocks[this.held]!
    this.held = null
    this.lift(b, false)
    b.body.setDepth(++this.top).setPosition(to.x, to.y)
  }

  /** Rules decide before any snap. A wrong shape is never turned into the right one. */
  private tryDoor(b: Block) {
    this.held = null
    this.lift(b, false)
    b.body.setDepth(++this.top)
    if (choose(b.shape) === 'fit') {
      this.done = true
      this.missed = null
      this.port.cue?.('house.success')
      this.snap(b)
    } else {
      this.missed = b.shape
      this.port.cue?.('house.retry')
      this.tweens.killTweensOf(this.frame)
      this.frame.setX(0)
      if (this.still) b.body.setPosition(this.from.x, this.from.y)
      else {
        this.tweens.add({ targets: this.frame, x: 6, duration: 70, yoyo: true, repeat: 3,
          onComplete: () => this.frame.setX(0) })
        this.tweens.add({ targets: b.body, x: this.from.x, y: this.from.y, duration: 560, ease: 'Back.out' })
      }
    }
  }

  private snap(b: Block) {
    b.shadow.setVisible(false)
    this.tweens.killTweensOf(this.beacon)
    this.beacon.setVisible(false)
    if (this.still) {
      b.body.setPosition(door.x, door.y)
      this.celebrate()
      return
    }
    this.tweens.add({ targets: b.body, x: door.x, y: door.y, duration: 380, ease: 'Quad.out',
      onComplete: () => {
        this.tweens.add({ targets: b.body, scaleX: 1.08, scaleY: 0.9, duration: 120, yoyo: true })
        this.celebrate()
      } })
  }

  private celebrate() {
    for (const p of panes) {
      const light = this.add.graphics().fillStyle(0xffe58a, 0.7).fillRoundedRect(p.x - 32, p.y - 25, 64, 50, 9)
      this.glow.add(light)
      if (!this.still) this.tweens.add({ targets: light, alpha: { from: 0, to: 1 }, duration: 500 })
    }
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (1.05 + i * 0.15)
      const sparkle = this.add.star(door.x + Math.cos(a) * (this.radius + 30),
        door.y + Math.sin(a) * (this.radius + 30), 5, 9, 20, i % 2 ? 0xffc036 : 0xfff3b0).setStrokeStyle(3, 0xfff7d6)
      this.effects.add(sparkle)
      if (!this.still) {
        this.tweens.add({ targets: sparkle, x: sparkle.x + Math.cos(a) * 60, y: sparkle.y + Math.sin(a) * 60,
          angle: 70, alpha: 0, duration: 1100, ease: 'Quad.out', delay: i * 40 })
      } else this.time.delayedCall(1600, () => sparkle.destroy())
    }
    if (!this.still) {
      this.tweens.add({ targets: this.building, y: home.y - 10, duration: 160, yoyo: true, repeat: 1, ease: 'Sine.out' })
      for (let i = 0; i < 3; i++) this.time.delayedCall(i * 260, () => this.puff())
    }
  }

  next() {
    if (this.task === 'circle' && !this.done) return
    this.task = 'circle'
    this.round++
    this.done = this.interrupted = false
    this.missed = null
    this.layout()
    this.port.cue?.('house.circle')
    this.publish()
  }
}

export const createHouse = (port: SessionPort) => new House(port)

import Phaser from 'phaser'
import type { Action, Controls, SessionPort } from '../../runtime/contract'
import { preloadArt, prepareArt } from '../art'
import { choose, LEVELS, place, plan, spots, type Shape, type Socket, type Step } from './rules'

type Point = { x: number; y: number }
type Block = {
  shape: Shape; size: number; scale: number
  body: Phaser.GameObjects.Container; face: Phaser.GameObjects.Image; shadow: Phaser.GameObjects.Ellipse
}

const W = 1200
const H = 720
const door = { x: 840, y: 460 }
/** The painted cottage, sized so its wall holds the round door between the two windows. */
const home = { x: 840, y: 355, width: 500, height: 446 }
const painted = (fx: number, fy: number) =>
  ({ x: home.x + (fx - 0.5) * home.width, y: home.y + (fy - 0.5) * home.height })
const chimney = painted(0.76, 0.05)
const panes = [painted(0.19, 0.627), painted(0.8, 0.627)]
const pane = { width: 0.11 * home.width, height: 0.13 * home.height }
/** Bông sits on the far edge of the mat, just behind the blocks. */
const friend = { x: 305, y: 417, width: 160 }
const [coral, honey, teal, sky, leaf] = [0xe8735a, 0xf2c14e, 0x4fb3a9, 0x6aa7d8, 0x8cc152]
const names: Record<Shape, string> = { circle: 'tròn', square: 'vuông', triangle: 'tam giác', diamond: 'thoi' }
/** Corner points of a polygon block or hole, half-size `s`, centred on (x, y). */
const corners = (shape: Shape, x: number, y: number, s: number) => shape === 'square'
  ? [[x - s, y - s], [x + s, y - s], [x + s, y + s], [x - s, y + s]]
  : shape === 'triangle' ? [[x, y - s], [x + s, y + s], [x - s, y + s]]
  : [[x, y - s], [x + s, y], [x, y + s], [x - s, y]]
/** Shaped holes for levels 2..6: the door, an attic hole in the roof, and the two windows. */
const sockets: Record<Socket, Point> = {
  door: door, roof: { x: 840, y: 268 }, left: { x: 688, y: 414 }, right: { x: 990, y: 414 },
}
/** Anywhere on the cottage counts as a drop on the house in levels 2..6. */
const cottage = { left: 600, right: 1080, top: 140, bottom: 580 }
/** Seven mat spots for levels 2..6, clear of Bông and of each other. */
const mat: Point[] = [
  { x: 110, y: 480 }, { x: 250, y: 500 }, { x: 400, y: 490 }, { x: 530, y: 470 },
  { x: 160, y: 620 }, { x: 320, y: 630 }, { x: 480, y: 610 },
]
/** Level 2 uses close warm shades, so colour never tells the square apart. */
const warm = [0xf2c14e, 0xeea845, 0xf5cf63, 0xe9b54a]
const cues = ['house.circle', 'house.square', 'house.triangle', 'house.order', 'house.order', 'house.order']
const goal = { x: 400, y: 92, gap: 88 }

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
  private level = 1
  private readonly replays: number[] = Array(LEVELS + 1).fill(-1)
  private steps: Step[] = []
  private filled = 0
  private readonly placed = new Set<number>()
  private misses = 0
  private hinted = false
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
  private bong!: Phaser.GameObjects.Image
  private frame!: Phaser.GameObjects.Graphics
  private beacon!: Phaser.GameObjects.Arc
  private glow!: Phaser.GameObjects.Container
  private effects!: Phaser.GameObjects.Container
  private hoverRing!: Phaser.GameObjects.Arc
  private mark!: Phaser.GameObjects.Graphics
  private strip!: Phaser.GameObjects.Graphics
  private hintRing!: Phaser.GameObjects.Arc

  constructor(private port: SessionPort) { super('house') }

  preload() {
    preloadArt(this)
  }

  create() {
    if (!prepareArt(this)) {
      this.port.onError?.()
      return
    }
    this.add.image(600, 360, 'valley').setDisplaySize(1280, 720)
    this.add.image(290, 540, 'toys', 'mat').setDisplaySize(700, 330)
    this.add.ellipse(friend.x, friend.y - 8, friend.width * 1.02, 34, 0x67381e, 0.16)
    this.add.ellipse(friend.x, friend.y - 4, friend.width * 0.8, 22, 0x67381e, 0.2)
    this.bong = this.add.image(friend.x, friend.y, 'toys', 'bong').setOrigin(0.5, 0.98)
    this.bong.setScale(friend.width / this.bong.width)
    if (!this.still) this.tweens.add({ targets: this.bong, y: friend.y - 5, duration: 1300,
      ease: 'Sine.inOut', yoyo: true, repeat: -1 })
    this.add.ellipse(home.x, home.y + 206, 470, 40, 0x5e3b25, 0.16)
    this.add.ellipse(home.x, home.y + 214, 540, 58, 0x67381e, 0.1)
    this.building = this.add.image(home.x, home.y, 'playthings', 'cottage')
      .setDisplaySize(home.width, home.height).setDepth(1)
    this.frame = this.add.graphics().setDepth(2)
    this.beacon = this.add.circle(door.x, door.y, 80).setStrokeStyle(7, 0xfff3b0, 0.95).setDepth(2)
    this.glow = this.add.container().setDepth(3)
    this.effects = this.add.container().setDepth(200)
    this.hoverRing = this.add.circle(0, 0, 10).setStrokeStyle(7, 0xfff3b0).setVisible(false)
    this.mark = this.add.graphics().setDepth(2)
    this.strip = this.add.graphics().setDepth(4)
    this.hintRing = this.add.circle(0, 0, 10).setStrokeStyle(8, 0xffc036).setVisible(false)
    if (!this.still) this.time.addEvent({ delay: 2600, loop: true, callback: () => this.puff() })
    this.layout()
    this.port.onReady?.(this)
    this.port.cue?.('house.free')
    this.publish()
  }

  /** Felt-paper block: a keyline, a deeper layer underneath, a soft rim, a lighter top layer and paper grain. */
  private texture(shape: Shape, color: number) {
    const key = `house-${shape}-${color.toString(16)}`
    if (this.textures.exists(key)) return key
    const base = Phaser.Display.Color.IntegerToColor(color)
    const tone = (c: Phaser.Display.Color, alpha: number) => `rgba(${c.red},${c.green},${c.blue},${alpha})`
    const side = base.clone().darken(16)
    const light = base.clone().lighten(10)
    const canvas = this.textures.createCanvas(key, 136, 136)!
    const g = canvas.getContext()
    const [cx, cy, r] = [68, 62, 60]
    const outline = (dx: number, dy: number, k: number) => {
      const [x, y, s] = [cx + dx, cy + dy, r * k]
      g.beginPath()
      if (shape === 'circle') return g.arc(x, y, s, 0, Math.PI * 2)
      const points = corners(shape, x, y, s)
      const round = (shape === 'triangle' ? 11 : 16) * k
      const last = points.at(-1)!
      g.moveTo((last[0]! + points[0]![0]!) / 2, (last[1]! + points[0]![1]!) / 2)
      points.forEach(([px, py], i) => {
        const [nx, ny] = points[(i + 1) % points.length]!
        g.arcTo(px!, py!, nx!, ny!, round)
      })
      g.closePath()
    }
    // A warm off-white keyline under the silhouette keeps each block clear of the gingham.
    g.strokeStyle = 'rgba(255,247,230,0.95)'
    g.lineWidth = 8
    g.lineJoin = 'round'
    outline(0, 7, 1)
    g.stroke()
    outline(0, 0, 1)
    g.stroke()
    outline(0, 7, 1)
    g.fillStyle = tone(side, 1)
    g.fill()
    outline(0, 0, 1)
    g.fillStyle = tone(base, 1)
    g.fill()
    g.save()
    g.clip()
    // A second, lighter sheet sits slightly up and left, like layered paper.
    outline(-3, shape === 'triangle' ? 8 : -4, 0.8)
    g.fillStyle = tone(light, 0.55)
    g.fill()
    outline(0, 0, 1)
    g.strokeStyle = tone(side, 0.45)
    g.lineWidth = 9
    g.stroke()
    let seed = color % 997 + shape.length * 31
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
    for (let k = 0; k < 900; k++) {
      g.fillStyle = random() < 0.5 ? 'rgba(255,250,235,0.16)' : tone(side, 0.14)
      g.fillRect(random() * 136, random() * 136, 1 + random() * 1.6, 1 + random() * 1.6)
    }
    g.restore()
    outline(0, 0, 1)
    g.strokeStyle = tone(side, 0.7)
    g.lineWidth = 2
    g.stroke()
    canvas.refresh()
    return key
  }

  private block(shape: Shape, color: number, at: Point, size: number, i: number): Block {
    const scale = size / 120
    const shadow = this.add.ellipse(0, size * 0.56, size * 1.02, size * 0.22, 0x67381e, 0.2)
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
    this.tweens.killTweensOf([this.beacon, this.building, this.frame, this.mark, this.hintRing])
    this.building.setY(home.y)
    this.frame.setX(0)
    this.held = null
    this.top = 20
    const levelled = this.task === 'circle' && this.level > 1
    const guided = this.task === 'circle' && !levelled
    const r = rounds[Math.max(this.round, 0) % rounds.length]!
    let specs: [Shape, number, Point, number][]
    if (levelled) {
      const p = plan(this.level, this.round)
      const at = spots(p.pieces.length, this.level, this.round)
      const tones = this.level === 2 ? warm : [coral, honey, teal, sky, leaf]
      this.steps = p.steps
      specs = p.pieces.map((s, i) => [s, tones[(i + this.round) % tones.length]!, mat[at[i]!]!, p.size])
      this.radius = p.size / 2 + 6
    } else {
      this.steps = []
      specs = guided
        ? ([['circle', r.color], ['square', r.color], ['triangle', r.other]] as const)
          .map(([s, c], i) => [s, c, slots[r.order[i]!]!, r.size])
        : free.map(([s, c, at]) => [s, c, at, 104])
      this.radius = guided ? r.size / 2 + 6 : 58
    }
    this.blocks = specs.map(([s, c, at, size], i) => this.block(s, c, at, size, i))
    if (levelled) this.drawSockets()
    else this.drawDoor()
    this.drawGoal()
    this.hintRing.setVisible(false)
    this.beacon.setRadius(this.radius + 22).setVisible(guided).setAlpha(0.8).setScale(1)
    if (guided && !this.still) {
      this.tweens.add({ targets: this.beacon, scale: 1.12, alpha: 0.2, duration: 900,
        ease: 'Sine.inOut', yoyo: true, repeat: -1 })
    }
  }

  private fill(g: Phaser.GameObjects.Graphics, shape: Shape, x: number, y: number, s: number) {
    if (shape === 'circle') g.fillCircle(x, y, s)
    else g.fillPoints(corners(shape, x, y, s).map(([px, py]) => ({ x: px!, y: py! })), true)
  }

  /** Each goal step gets a hole in the shape it needs, with the same wooden ring as the round door. */
  private drawSockets() {
    const g = this.frame.clear()
    const R = this.radius
    for (const { shape, socket } of this.steps) {
      const { x, y } = sockets[socket]
      g.fillStyle(0x7a4a2a, 0.22)
      this.fill(g, shape, x, y + 6, R + 17)
      g.fillStyle(0xb7783f)
      this.fill(g, shape, x, y + 3, R + 14)
      g.fillStyle(0xd99a55)
      this.fill(g, shape, x, y, R + 14)
      g.fillStyle(0x8a5530, 0.5)
      this.fill(g, shape, x, y, R + 3)
      g.fillStyle(0x3f2416)
      this.fill(g, shape, x, y, R)
    }
  }

  /**
   * Levels 2..6: a paper card of the goal shapes in order, top left, and a pulsing gold outline on
   * the next hole. Placed steps turn honey, the next one has a gold frame; the rest stay brown.
   */
  private drawGoal() {
    const s = this.strip.clear()
    this.tweens.killTweensOf(this.mark)
    this.mark.clear().setScale(1).setAlpha(1)
    const n = this.steps.length
    if (!n) return
    const width = n * goal.gap + 32
    s.fillStyle(0x67381e, 0.16).fillRoundedRect(goal.x - width / 2, goal.y - 44, width, 96, 24)
    s.fillStyle(0xfff6e2, 0.95).fillRoundedRect(goal.x - width / 2, goal.y - 48, width, 96, 24)
    s.lineStyle(4, 0xd99a55).strokeRoundedRect(goal.x - width / 2, goal.y - 48, width, 96, 24)
    this.steps.forEach(({ shape }, i) => {
      const x = goal.x + (i - (n - 1) / 2) * goal.gap
      if (i === this.filled && !this.done) {
        s.lineStyle(6, 0xffc036).strokeRoundedRect(x - 38, goal.y - 38, 76, 76, 16)
      }
      s.fillStyle(i < this.filled ? 0xf2c14e : 0x8a5530, i < this.filled ? 1 : 0.85)
      this.fill(s, shape, x, goal.y, 24)
    })
    const next = this.steps[this.filled]
    if (this.done || !next) return
    const at = sockets[next.socket]
    this.mark.setPosition(at.x, at.y).lineStyle(7, 0xfff3b0, 0.95)
    const R = this.radius + 22
    if (next.shape === 'circle') this.mark.strokeCircle(0, 0, R)
    else this.mark.strokePoints(corners(next.shape, 0, 0, R).map(([px, py]) => ({ x: px!, y: py! })), true, true)
    if (!this.still) {
      this.tweens.add({ targets: this.mark, scale: 1.1, alpha: 0.25, duration: 900,
        ease: 'Sine.inOut', yoyo: true, repeat: -1 })
    }
  }

  /** After two wrong tries on one step, a gold ring circles a piece that fits. This is real help. */
  private showHint() {
    this.tweens.killTweensOf(this.hintRing)
    this.hintRing.setVisible(false).setScale(1).setAlpha(1)
    const next = this.steps[this.filled]
    if (this.done || !next || this.misses < 2) return
    const i = this.blocks.findIndex((b, k) => b.shape === next.shape && !this.placed.has(k) && k !== this.held)
    const b = this.blocks[i]
    if (!b) return
    this.hinted = true
    this.hintRing.setPosition(b.body.x, b.body.y).setRadius(b.size * 0.66).setDepth(b.body.depth + 0.5).setVisible(true)
    if (!this.still) {
      this.tweens.add({ targets: this.hintRing, scale: 1.12, alpha: 0.35, duration: 700,
        ease: 'Sine.inOut', yoyo: true, repeat: -1 })
    }
  }

  /** A soft wooden ring around a deep, warm hole. No dark outline. */
  private drawDoor() {
    const { x, y } = door
    const R = this.radius
    const g = this.frame.clear()
    g.fillStyle(0x7a4a2a, 0.22).fillCircle(x, y + 6, R + 17)
    g.fillStyle(0xb7783f).fillCircle(x, y + 3, R + 14)
    g.fillStyle(0xd99a55).fillCircle(x, y, R + 14)
    g.fillStyle(0xf0c27e, 0.55).fillCircle(x - 2, y - 3, R + 9)
    for (let i = 0; i < 40; i++) {
      const a = i * 2.39996
      const d = R + 3 + (i * 7 % 10)
      g.fillStyle(i % 3 ? 0xfbe0ac : 0x9c6436, i % 3 ? 0.35 : 0.22)
        .fillCircle(x + Math.cos(a) * d, y + Math.sin(a) * d, 1.4 + (i % 2))
    }
    g.fillStyle(0x8a5530, 0.5).fillCircle(x, y, R + 3)
    g.fillStyle(0x3f2416).fillCircle(x, y, R)
    g.fillStyle(0x5b3622, 0.75).fillCircle(x, y + R * 0.24, R * 0.7)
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
    const next = this.steps[this.filled]
    const count = this.steps.length > 1 ? ` (khối ${this.filled + 1}/${this.steps.length})` : ''
    const base = this.task === 'free' ? 'Chơi tự do với các khối gỗ'
      : this.level > 1 ? (this.done ? 'Ngôi nhà đã ghép xong'
        : this.missed ? `Khối ${names[this.missed]} chưa vừa chỗ sáng`
        : `Ghép khối ${names[next!.shape]} vào chỗ sáng${count}`)
      : this.done ? 'Khối tròn đã vừa ô cửa'
      : this.missed ? `Khối ${names[this.missed]} chưa vừa ô cửa` : 'Tìm miếng hình tròn cho ô cửa'
    const prompt = !this.done ? cues[this.level - 1]! : this.level > 1 ? 'house.win' : 'house.success'
    this.port.onState?.({
      task: this.task, skill: 'shape-matching', status: [base, holding].filter(Boolean).join('. '),
      hinted: this.hinted, interrupted: this.interrupted, done: this.done,
      ...(this.task === 'circle' ? { level: this.level, prompt } : {}),
    })
  }

  hitTest(x: number, y: number) {
    if (this.done || x < 0 || y < 0 || x > W || y > H) return null
    if (this.held !== null && this.steps.length) {
      const c = cottage
      return x >= c.left && x <= c.right && y >= c.top && y <= c.bottom ? 'door' : 'floor'
    }
    if (this.held !== null) return Math.hypot(x - door.x, y - door.y) <= this.radius + 30 ? 'door' : 'floor'
    let target: string | null = null
    let depth = -Infinity
    for (const [i, b] of this.blocks.entries()) {
      if (!this.placed.has(i) && Math.hypot(x - b.body.x, y - b.body.y) <= b.size * 0.6 && b.body.depth > depth) {
        depth = b.body.depth
        target = 'block-' + i
      }
    }
    return target
  }

  isGrabbable(target: string) {
    const i = this.index(target)
    return !this.done && this.held === null && this.blocks[i] !== undefined && !this.placed.has(i)
  }

  isHolding() { return this.held !== null }

  hover(target: string | null) {
    const b = target && this.isGrabbable(target) ? this.blocks[this.index(target)] : undefined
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
      if (!b || this.placed.has(i)) return
      this.tweens.killTweensOf(b.body)
      this.held = i
      this.hoverRing.setVisible(false)
      this.from = { x: b.body.x, y: b.body.y }
      b.body.setDepth(100).setScale(1).setAlpha(1)
      this.lift(b, true)
      if (this.hintRing.visible) this.showHint()
    } else if (action.kind === 'drop' && this.held !== null) {
      const b = this.blocks[this.held]!
      if (action.target === 'door' && this.steps.length) this.tryStep(b)
      else if (action.target === 'door' && this.task === 'circle') this.tryDoor(b)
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
    if (this.steps.length) this.showHint()
  }

  /** Levels 2..6: the rules judge the next goal step, wherever on the cottage the piece lands. */
  private tryStep(b: Block) {
    const i = this.held!
    this.held = null
    this.lift(b, false)
    b.body.setDepth(++this.top)
    const target = this.steps[this.filled]!
    if (place(this.steps, this.filled, b.shape) === 'fit') {
      this.placed.add(i)
      this.filled++
      this.misses = 0
      this.missed = null
      this.done = this.filled === this.steps.length
      if (this.done) this.port.cue?.('house.win')
      else this.port.effect?.('pop')
      this.drawGoal()
      this.showHint()
      this.snap(b, sockets[target.socket], this.done)
    } else {
      this.missed = b.shape
      this.misses++
      this.port.cue?.('house.again')
      this.back(b)
      this.showHint()
    }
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
      this.back(b)
    }
  }

  /** A wrong piece: the holes shake gently and the piece goes home. */
  private back(b: Block) {
    this.tweens.killTweensOf(this.frame)
    this.frame.setX(0)
    if (this.still) b.body.setPosition(this.from.x, this.from.y)
    else {
      this.tweens.add({ targets: this.frame, x: 6, duration: 70, yoyo: true, repeat: 3,
        onComplete: () => this.frame.setX(0) })
      this.tweens.add({ targets: b.body, x: this.from.x, y: this.from.y, duration: 560, ease: 'Back.out' })
    }
  }

  private snap(b: Block, at: Point = door, finish = true) {
    b.shadow.setVisible(false)
    this.tweens.killTweensOf(this.beacon)
    this.beacon.setVisible(false)
    if (this.still) {
      b.body.setPosition(at.x, at.y)
      if (finish) this.celebrate(at)
      return
    }
    this.tweens.add({ targets: b.body, x: at.x, y: at.y, duration: 380, ease: 'Quad.out',
      onComplete: () => {
        this.tweens.add({ targets: b.body, scaleX: 1.08, scaleY: 0.9, duration: 120, yoyo: true })
        if (finish) this.celebrate(at)
      } })
  }

  private celebrate(at: Point = door) {
    for (const p of panes) {
      const light = this.add.graphics().fillStyle(0xffe58a, 0.7)
        .fillRoundedRect(p.x - pane.width / 2, p.y - pane.height / 2, pane.width, pane.height, 6)
      this.glow.add(light)
      if (!this.still) this.tweens.add({ targets: light, alpha: { from: 0, to: 1 }, duration: 500 })
    }
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (1.05 + i * 0.15)
      const sparkle = this.add.star(at.x + Math.cos(a) * (this.radius + 30),
        at.y + Math.sin(a) * (this.radius + 30), 5, 9, 20, i % 2 ? 0xffc036 : 0xfff3b0).setStrokeStyle(3, 0xfff7d6)
      this.effects.add(sparkle)
      if (!this.still) {
        this.tweens.add({ targets: sparkle, x: sparkle.x + Math.cos(a) * 60, y: sparkle.y + Math.sin(a) * 60,
          angle: 70, alpha: 0, duration: 1100, ease: 'Quad.out', delay: i * 40 })
      } else this.time.delayedCall(1600, () => sparkle.destroy())
    }
    if (!this.still) {
      this.tweens.add({ targets: this.building, y: home.y - 10, duration: 160, yoyo: true, repeat: 1, ease: 'Sine.out' })
      this.tweens.add({ targets: this.bong, angle: -8, duration: 250, yoyo: true, repeat: 2 })
      for (let i = 0; i < 3; i++) this.time.delayedCall(i * 260, () => this.puff())
    }
  }

  next(level = 1) {
    if (this.task === 'circle' && !this.done) return
    this.task = 'circle'
    this.level = Math.min(LEVELS, Math.max(1, Math.floor(level) || 1))
    this.round = ++this.replays[this.level]!
    this.done = this.interrupted = this.hinted = false
    this.missed = null
    this.filled = this.misses = 0
    this.placed.clear()
    this.layout()
    this.port.cue?.(cues[this.level - 1]!)
    this.publish()
  }
}

export const createHouse = (port: SessionPort) => new House(port)

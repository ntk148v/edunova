import Phaser from 'phaser'
import type { Action, Controls, SessionPort } from '../../runtime/contract'
import { preloadArt, prepareArt } from '../art'
import { checkCount, pop } from './rules'

type Point = { x: number; y: number }
type Task = 'free' | 'count'
interface Bubble {
  image: Phaser.GameObjects.Image
  home: Point
  color: number
  radius: number
  popped: boolean
}

const bell = { x: 1050, y: 590 }
// Colours sampled from valley.png: roof coral, terrace yellow, river teal, plus a soft lilac.
const colors = [0xf08a6c, 0xf6c64a, 0x5cbfc4, 0xb59be0]
// Free play keeps clear of the bell and of the DOM button area (x 410–790, y 610–720).
const freeSlots: Point[] = [
  { x: 190, y: 260 }, { x: 420, y: 180 }, { x: 640, y: 320 },
  { x: 860, y: 190 }, { x: 1040, y: 330 }, { x: 330, y: 470 },
]
const layouts: Point[][] = [
  [{ x: 270, y: 320 }, { x: 600, y: 260 }, { x: 930, y: 320 }],
  [{ x: 220, y: 330 }, { x: 480, y: 230 }, { x: 740, y: 320 }, { x: 990, y: 240 }],
]

/** Bông and the soap jar sit on the mat between the bubbles and the bell, clear of every target. */
const friend = { x: 845, y: 650, width: 170 }
const jar = { x: 722, y: 602, width: 82 }

// Two goal slots above the bell show the target count without sound.
const goals: Point[] = [{ x: 1000, y: 455 }, { x: 1090, y: 455 }]

const css = (color: number, alpha: number) =>
  `rgba(${color >> 16},${(color >> 8) & 255},${color & 255},${alpha})`

class Bubbles extends Phaser.Scene implements Controls {
  private task: Task = 'free'
  private layoutIndex = 0
  private popped: ReadonlySet<number> = new Set()
  private freePops = 0
  private done = false
  private interrupted = false
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)').matches
  private bubbles: Bubble[] = []
  private chime!: Phaser.GameObjects.Image
  private bong!: Phaser.GameObjects.Image
  private marks!: Phaser.GameObjects.Container
  private goalMarks!: Phaser.GameObjects.Container
  private effects!: Phaser.GameObjects.Container

  constructor(private port: SessionPort) { super('bubbles') }

  preload() {
    preloadArt(this)
  }

  create() {
    if (!prepareArt(this)) {
      this.port.onError?.()
      return
    }
    colors.forEach(color => this.paint(color))
    this.add.image(600, 360, 'valley').setDisplaySize(1280, 720)
    this.add.image(850, 610, 'toys', 'mat').setDisplaySize(760, 260)
    this.add.ellipse(friend.x, friend.y - 6, friend.width * 0.95, 30, 0x67381e, 0.18)
    this.add.ellipse(jar.x, jar.y - 4, jar.width * 1.1, 18, 0x67381e, 0.2)
    this.bong = this.add.image(friend.x, friend.y, 'toys', 'bong').setOrigin(0.5, 0.98).setFlipX(true)
    this.bong.setScale(friend.width / this.bong.width)
    const soap = this.add.image(jar.x, jar.y, 'playthings', 'jar').setOrigin(0.5, 0.99)
    soap.setScale(jar.width / soap.width)
    this.add.ellipse(bell.x, bell.y + 82, 146, 26, 0x5e3b25, 0.2)
    this.chime = this.add.image(bell.x, bell.y, 'toys', 'bell')
    this.chime.setScale(148 / this.chime.width).setOrigin(0.5, 0.42).setDepth(3)
    this.marks = this.add.container().setDepth(4)
    this.goalMarks = this.add.container().setDepth(4)
    this.effects = this.add.container().setDepth(9)
    this.layout()
    this.port.onReady?.(this)
    this.port.cue?.('bubbles.free')
    this.publish()
  }

  /** Paint one soap bubble in soft watercolour: tinted wash, bright rim, gentle rainbow, a quiet shine and paper grain. */
  private paint(color: number) {
    const size = 256, c = 128, r = 116, tau = Math.PI * 2
    const texture = this.textures.createCanvas('bubble-' + color, size, size)!
    const g = texture.getContext()
    const body = g.createRadialGradient(c - 30, c - 36, 8, c, c, r)
    body.addColorStop(0, 'rgba(255,252,240,0.5)')
    body.addColorStop(0.55, css(color, 0.24))
    body.addColorStop(0.88, css(color, 0.5))
    body.addColorStop(1, css(color, 0.8))
    g.fillStyle = body
    g.beginPath(); g.arc(c, c, r, 0, tau); g.fill()
    g.save()
    g.beginPath(); g.arc(c, c, r, 0, tau); g.clip()
    let seed = color % 997
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647
    for (let k = 0; k < 1400; k++) {
      g.fillStyle = random() < 0.5 ? 'rgba(255,250,236,0.12)' : css(color, 0.1)
      g.fillRect(random() * size, random() * size, 1 + random() * 2, 1 + random() * 2)
    }
    g.restore()
    g.lineCap = 'round'
    for (const [from, to, tint] of [
      [0.1, 0.9, 'rgba(255,186,206,0.5)'], [1.15, 1.95, 'rgba(150,222,210,0.45)'],
      [3.5, 4.3, 'rgba(255,232,168,0.55)'], [4.55, 5.2, 'rgba(200,184,250,0.42)'],
    ] as const) {
      g.strokeStyle = tint; g.lineWidth = 10
      g.beginPath(); g.arc(c, c, r - 9, from, to); g.stroke()
    }
    // A deeper line just outside and a near-white rim keep each bubble easy to aim at.
    const edge = Phaser.Display.Color.IntegerToColor(color).darken(22).color
    g.strokeStyle = css(edge, 0.4); g.lineWidth = 3
    g.beginPath(); g.arc(c, c, r + 2.5, 0, tau); g.stroke()
    g.strokeStyle = 'rgba(255,253,246,0.95)'; g.lineWidth = 4
    g.beginPath(); g.arc(c, c, r - 2, 0, tau); g.stroke()
    g.strokeStyle = 'rgba(255,255,250,0.32)'; g.lineWidth = 7
    g.beginPath(); g.arc(c, c, r - 24, 0.3 * Math.PI, 0.72 * Math.PI); g.stroke()
    g.save()
    g.translate(c - 46, c - 52); g.rotate(-0.65)
    const shine = g.createRadialGradient(0, 0, 0, 0, 0, 38)
    shine.addColorStop(0, 'rgba(255,253,245,0.8)')
    shine.addColorStop(1, 'rgba(255,253,245,0)')
    g.fillStyle = shine
    g.beginPath(); g.ellipse(0, 0, 40, 20, 0, 0, tau); g.fill()
    g.restore()
    g.fillStyle = 'rgba(255,253,245,0.7)'
    g.beginPath(); g.arc(c + 40, c - 66, 7, 0, tau); g.fill()
    texture.refresh()
  }

  private layout() {
    this.time.removeAllEvents()
    this.tweens.killAll()
    this.chime.setAngle(0)
    this.bong.setPosition(friend.x, friend.y).setAngle(0)
    if (!this.still) this.tweens.add({ targets: this.bong, y: friend.y - 5, duration: 1300,
      ease: 'Sine.inOut', yoyo: true, repeat: -1 })
    for (const bubble of this.bubbles) bubble.image.destroy()
    this.marks.removeAll(true)
    this.effects.removeAll(true)
    const free = this.task === 'free'
    const points = free ? freeSlots : layouts[this.layoutIndex]!
    this.bubbles = points.map((home, i) => {
      const color = colors[i % colors.length]!
      const image = this.add.image(home.x, home.y, 'bubble-' + color).setDepth(5)
      const bubble = { image, home, color, radius: free ? 78 : 95, popped: false }
      this.inflate(bubble, i, false)
      return bubble
    })
    this.drawGoals()
  }

  /** Two slots fill with a bubble as the child pops; they turn coral when too many are popped. */
  private drawGoals() {
    this.goalMarks.removeAll(true)
    if (this.task === 'free') return
    const over = this.popped.size > 2
    goals.forEach((at, i) => {
      const filled = i < this.popped.size
      this.goalMarks.add(this.add.circle(at.x, at.y + 4, 36, 0x5e3b25, 0.16))
      this.goalMarks.add(this.add.circle(at.x, at.y, 36, 0xfffdf2, 0.85)
        .setStrokeStyle(5, over ? 0xf08a6c : filled ? 0xf6c64a : 0xd9c9a8))
      if (filled) {
        this.goalMarks.add(this.add.image(at.x, at.y, 'bubble-' + colors[i]).setScale(56 / 232))
      } else {
        this.goalMarks.add(this.add.circle(at.x, at.y, 22).setStrokeStyle(3, 0xc9b48e, 0.8))
      }
    })
  }

  private inflate(bubble: Bubble, i: number, grow: boolean) {
    const { image, home, radius } = bubble
    const scale = radius * 2 / 232
    bubble.popped = false
    this.tweens.killTweensOf(image)
    image.setPosition(home.x, home.y).setScale(grow && !this.still ? 0.05 : scale).setAngle(0).setVisible(true)
    if (this.still) return
    if (grow) this.tweens.add({ targets: image, scale, duration: 420, ease: 'Back.out' })
    this.tweens.add({ targets: image, y: home.y - 14, x: home.x + (i % 2 ? -7 : 7),
      scaleX: scale * 1.04, scaleY: scale * 0.97, angle: i % 2 ? -4 : 4,
      duration: 1500 + 170 * i, delay: grow ? 420 : 0, ease: 'Sine.inOut', yoyo: true, repeat: -1 })
  }

  private publish() {
    const total = this.bubbles.length
    const status = this.task === 'free'
      ? `Chơi tự do. Đã làm vỡ ${this.freePops} quả bong bóng`
      : this.done ? 'Đúng rồi, hai quả bong bóng!'
        : `Đã làm vỡ ${this.popped.size} quả. Còn ${total - this.popped.size} quả. Gõ chuông khi xong`
    this.port.onState?.({
      task: this.task, skill: 'counting', status,
      hinted: false, interrupted: this.interrupted, done: this.done,
    })
  }

  hitTest(x: number, y: number) {
    if (this.done || x < 0 || y < 0 || x > 1200 || y > 720) return null
    if (((x - bell.x) / 96) ** 2 + ((y - bell.y) / 113) ** 2 <= 1) return 'bell'
    let distance = Infinity
    let target = null
    this.bubbles.forEach((b, i) => {
      const d = Math.hypot(x - b.image.x, y - b.image.y)
      if (!b.popped && d <= b.radius * 1.08 && d < distance) {
        distance = d
        target = 'bubble-' + (i + 1)
      }
    })
    return target
  }

  /** A bubble pops under a pointing fingertip. The bell still needs a deliberate hold. */
  isTappable(target: string) { return target.startsWith('bubble-') }

  isHolding() { return false }

  preview() {}

  dispatch(action: Action) {
    if (this.done) return
    if (action.kind === 'pause') {
      this.interrupted = true
      return this.publish()
    }
    if (action.kind !== 'select') return
    if (action.target === 'bell') this.ring()
    else {
      const id = Number(/^bubble-(\d+)$/.exec(action.target)?.[1])
      const bubble = this.bubbles[id - 1]
      if (!bubble || bubble.popped) return
      this.burst(bubble)
      this.port.effect?.('pop')
      if (this.task === 'count') {
        this.popped = pop(this.popped, id)
        this.mark(bubble)
        this.drawGoals()
      } else {
        this.freePops += 1
        this.time.delayedCall(1100, () => {
          const { x, y } = freeSlots[id - 1]!
          bubble.home = { x: x + Phaser.Math.Between(-30, 30), y: y + Phaser.Math.Between(-20, 20) }
          this.inflate(bubble, id - 1, true)
        })
      }
    }
    this.publish()
  }

  /** Splash ring, droplets and a sparkle where a bubble bursts. */
  private burst(bubble: Bubble) {
    const { image, color, radius } = bubble
    const { x, y } = image
    bubble.popped = true
    this.tweens.killTweensOf(image)
    image.setVisible(false)
    const ring = this.add.circle(x, y, radius * 0.9).setStrokeStyle(6, 0xfffdf2, 0.95)
    const pieces: Phaser.GameObjects.Shape[] = [ring]
    for (let k = 0; k < 10; k++) {
      const angle = k / 10 * Math.PI * 2 + 0.2
      const drop = this.add.circle(x + Math.cos(angle) * radius * 0.7, y + Math.sin(angle) * radius * 0.7,
        k % 2 ? 7 : 10, k % 3 ? color : 0xffffff, 0.9).setStrokeStyle(2, 0xffffff, 0.8)
      pieces.push(drop)
      if (!this.still) this.tweens.add({ targets: drop, x: x + Math.cos(angle) * radius * 1.5,
        y: y + Math.sin(angle) * radius * 1.5 + 26, scale: 0.3, alpha: 0, duration: 560, ease: 'Quad.out' })
    }
    const sparkle = this.add.star(x, y, 5, 10, 24, 0xfff4b8).setStrokeStyle(3, 0xffffff)
    pieces.push(sparkle)
    this.effects.add(pieces)
    if (!this.still) {
      this.tweens.add({ targets: ring, scale: 1.35, alpha: 0, duration: 420, ease: 'Quad.out' })
      this.tweens.add({ targets: sparkle, scale: 1.6, angle: 72, alpha: 0, duration: 600 })
    }
    this.time.delayedCall(this.still ? 450 : 650, () => pieces.forEach(p => p.destroy()))
  }

  /** A soft dotted halo stays where a counted bubble was, so the child can see the count. */
  private mark(bubble: Bubble) {
    const { home, color, radius } = bubble
    for (let k = 0; k < 12; k++) {
      const angle = k / 12 * Math.PI * 2
      this.marks.add(this.add.circle(home.x + Math.cos(angle) * radius * 0.6,
        home.y + Math.sin(angle) * radius * 0.6, 6, color, 0.55))
    }
    this.marks.add(this.add.star(home.x, home.y, 5, 9, 20, color, 0.7).setStrokeStyle(3, 0xfffdf2, 0.9))
  }

  private swing() {
    const halo = this.add.ellipse(bell.x, bell.y, 194, 140, 0xffdf69, 0.25).setStrokeStyle(7, 0xfff9dd)
    this.effects.add(halo)
    this.tweens.killTweensOf(this.chime)
    this.chime.setAngle(0)
    if (this.still) {
      this.time.delayedCall(900, () => halo.destroy())
      return
    }
    this.tweens.add({ targets: halo, scale: 1.18, alpha: 0, duration: 780, repeat: 1, onComplete: () => halo.destroy() })
    this.tweens.add({ targets: this.chime, angle: -26, duration: 145, yoyo: true, repeat: 2 })
  }

  private ring() {
    this.port.effect?.('bell')
    this.swing()
    if (this.task === 'free') return
    if (checkCount(this.popped)) {
      this.done = true
      this.port.cue?.('bubbles.success')
      return this.celebrate()
    }
    this.port.cue?.('bubbles.retry')
    if (this.popped.size > 2) {
      this.popped = new Set()
      this.marks.removeAll(true)
      this.bubbles.forEach((b, i) => { if (b.popped) this.inflate(b, i, true) })
      this.drawGoals()
    }
  }

  private celebrate() {
    if (!this.still) this.tweens.add({ targets: this.bong, angle: 8, duration: 250, yoyo: true, repeat: 2 })
    for (const [i, bubble] of this.bubbles.entries()) {
      const { home } = bubble
      if (!bubble.popped) {
        if (!this.still) this.tweens.add({ targets: bubble.image, angle: 10, duration: 220,
          yoyo: true, repeat: 2, delay: 90 * i })
        continue
      }
      for (const side of [-1, 1]) {
        const star = this.add.star(home.x + side * 46, home.y - 20, 5, 12, 25, 0xffc036)
          .setStrokeStyle(4, 0xfff7d6)
        this.effects.add(star)
        if (!this.still) this.tweens.add({ targets: star, y: star.y - 80, angle: side * 50,
          duration: 950, ease: 'Quad.out', delay: side > 0 ? 140 : 0 })
        this.time.delayedCall(1900, () => star.destroy())
      }
    }
  }

  next() {
    if (this.task === 'free') this.layoutIndex = 0
    else if (this.done) this.layoutIndex = 1 - this.layoutIndex
    else return
    this.task = 'count'
    this.popped = new Set()
    this.done = this.interrupted = false
    this.layout()
    this.port.cue?.('bubbles.count')
    this.publish()
  }
}

export const createBubbles = (port: SessionPort) => new Bubbles(port)

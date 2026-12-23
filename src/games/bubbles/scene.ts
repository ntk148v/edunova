import Phaser from 'phaser'
import type { Action, Controls, SessionPort } from '../../runtime/contract'
import { preloadArt, prepareArt } from '../art'
import { levels, markNames, strip, type Mark, type Point } from './levels'
import { checkCount, complete, follows, pop } from './rules'

type Task = 'free' | 'count'
interface Bubble {
  image: Phaser.GameObjects.Image
  home: Point
  color: number
  radius: number
  popped: boolean
  mark?: Mark
}

const bell = { x: 1050, y: 590 }
// Colours sampled from valley.png: roof coral, terrace yellow, river teal, plus a soft lilac.
const colors = [0xf08a6c, 0xf6c64a, 0x5cbfc4, 0xb59be0]
// Free play keeps clear of the bell and of the DOM button area (x 410–790, y 610–720).
const freeSlots: Point[] = [
  { x: 190, y: 260 }, { x: 420, y: 180 }, { x: 640, y: 320 },
  { x: 860, y: 190 }, { x: 1040, y: 330 }, { x: 330, y: 470 },
]

/** Bông and the soap jar sit on the mat between the bubbles and the bell, clear of every target. */
const friend = { x: 845, y: 650, width: 170 }
const jar = { x: 722, y: 602, width: 82 }

// Level 1: two goal slots above the bell show the target count without sound.
const goals: Point[] = [{ x: 1000, y: 455 }, { x: 1090, y: 455 }]
const numbers = ['hai', 'ba', 'bốn']
const ink = '#6b3f26'
const cream = 'rgba(255,248,232,0.95)'

/** Trace one large symbol path centred on (x, y) with half-size s. */
function trace(g: CanvasRenderingContext2D, mark: Mark, x: number, y: number, s: number) {
  g.beginPath()
  if (mark === 'circle') g.arc(x, y, s * 0.78, 0, Math.PI * 2)
  else if (mark === 'square') g.rect(x - s * 0.72, y - s * 0.72, s * 1.44, s * 1.44)
  else if (mark === 'triangle') {
    g.moveTo(x, y - s * 0.9); g.lineTo(x + s * 0.92, y + s * 0.72); g.lineTo(x - s * 0.92, y + s * 0.72)
  } else if (mark === 'heart') {
    g.moveTo(x, y + s * 0.85)
    g.bezierCurveTo(x - s * 1.3, y - s * 0.1, x - s * 0.55, y - s * 1.05, x, y - s * 0.38)
    g.bezierCurveTo(x + s * 0.55, y - s * 1.05, x + s * 1.3, y - s * 0.1, x, y + s * 0.85)
  } else if (mark === 'moon') {
    // A crescent: the left of one circle, cut by a circle shifted right.
    const r = s * 0.88, a = Math.atan2(1, -0.6)
    g.arc(x, y, r, -Math.PI / 2, Math.PI / 2, true)
    g.arc(x + r * 0.6, y, r * Math.hypot(0.6, 1), a, Math.PI * 2 - a, false)
  } else {
    for (let k = 0; k < 10; k++) {
      const angle = -Math.PI / 2 + k * Math.PI / 5
      const d = k % 2 ? s * 0.45 : s
      g.lineTo(x + Math.cos(angle) * d, y + Math.sin(angle) * d)
    }
  }
  g.closePath()
}

/** A cocoa symbol on a cream keyline, clear on any bubble tint. */
function stamp(g: CanvasRenderingContext2D, mark: Mark, x: number, y: number, s: number) {
  trace(g, mark, x, y, s)
  g.lineJoin = 'round'
  g.strokeStyle = cream
  g.lineWidth = s * 0.3
  g.stroke()
  g.fillStyle = ink
  g.fill()
}

const css = (color: number, alpha: number) =>
  `rgba(${color >> 16},${(color >> 8) & 255},${color & 255},${alpha})`

class Bubbles extends Phaser.Scene implements Controls {
  private task: Task = 'free'
  /** 1-based level while in a challenge. */
  private level = 1
  /** Plays per level, so a replay of the same level gets its other layout. */
  private plays = levels.map(() => 0)
  private variant = 0
  private pattern: Mark[] = []
  /** Symbols already popped in order, and wrong taps on the current one. */
  private step = 0
  private misses = 0
  private hinted = false
  private hint?: Phaser.GameObjects.Arc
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
    colors.forEach(color => this.skin(color))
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

  /**
   * Paint one soap bubble in soft watercolour: tinted wash, bright rim, gentle rainbow, a quiet shine
   * and paper grain. A bubble with a mark carries its symbol, large, in the middle.
   */
  private skin(color: number, mark?: Mark) {
    const key = mark ? `bubble-${color}-${mark}` : 'bubble-' + color
    if (this.textures.exists(key)) return key
    const size = 256, c = 128, r = 116, tau = Math.PI * 2
    const texture = this.textures.createCanvas(key, size, size)!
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
    if (mark) stamp(g, mark, c, c + 6, 56)
    texture.refresh()
    return key
  }

  /** A symbol alone, for the target strip. */
  private symbol(mark: Mark) {
    const key = 'mark-' + mark
    if (this.textures.exists(key)) return key
    const texture = this.textures.createCanvas(key, 96, 96)!
    stamp(texture.getContext(), mark, 48, 50, 30)
    texture.refresh()
    return key
  }

  private spec() { return levels[this.level - 1]! }

  private ordered() { return this.task === 'count' && this.spec().kind === 'order' }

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
    this.hint = undefined
    const free = this.task === 'free'
    const spec = this.spec()
    let points: Point[] = freeSlots
    let marks: (Mark | undefined)[] = []
    this.pattern = []
    if (!free && spec.kind === 'count') points = spec.layouts[this.variant]!
    else if (!free && spec.kind === 'order') {
      const { pattern, bubbles } = spec.layouts[this.variant]!
      this.pattern = pattern
      points = bubbles.map(([, at]) => at)
      marks = bubbles.map(([mark]) => mark)
    }
    this.bubbles = points.map((home, i) => {
      const color = colors[i % colors.length]!
      const mark = marks[i]
      const image = this.add.image(home.x, home.y, this.skin(color, mark)).setDepth(5)
      const bubble = { image, home, color, radius: free ? 78 : spec.radius, popped: false, mark }
      this.inflate(bubble, i, false)
      return bubble
    })
    this.drawGoals()
  }

  private drawGoals() {
    this.tweens.killTweensOf(this.goalMarks.list)
    this.goalMarks.removeAll(true)
    if (this.task === 'free') return
    if (this.level === 1) return this.drawPair()
    if (this.ordered()) return this.drawPattern()
    this.drawCount()
  }

  /** A paper slot on the strip, with a soft contact shadow. */
  private slot(at: Point, stroke: number, width = 5) {
    this.goalMarks.add(this.add.circle(at.x, at.y + 4, 34, 0x5e3b25, 0.16))
    const disk = this.add.circle(at.x, at.y, 34, 0xfffdf2, 0.9).setStrokeStyle(width, stroke)
    this.goalMarks.add(disk)
    return disk
  }

  /**
   * Levels 2–3: one slot per bubble to pop. A popped bubble fills a slot; too many shows an
   * extra bubble crossed out, so the count reads without colour.
   */
  private drawCount() {
    const spec = this.spec()
    if (spec.kind !== 'count') return
    const { target } = spec
    const slots = strip(target)
    const over = this.popped.size > target
    slots.forEach((at, i) => {
      const filled = i < this.popped.size
      this.slot(at, over ? 0xf08a6c : filled ? 0xf6c64a : 0xd9c9a8)
      if (filled) this.goalMarks.add(this.add.image(at.x, at.y, 'bubble-' + colors[i % colors.length]).setScale(54 / 232))
      else this.goalMarks.add(this.add.circle(at.x, at.y, 21).setStrokeStyle(3, 0xc9b48e, 0.8))
    })
    if (!over) return
    const at = { x: slots[0]!.x - 84, y: slots[0]!.y }
    this.slot(at, 0xf08a6c)
    this.goalMarks.add(this.add.image(at.x, at.y, 'bubble-' + colors[0]).setScale(54 / 232).setAlpha(0.6))
    const cross = this.add.graphics().lineStyle(6, 0x8a3b2a, 0.9)
    cross.lineBetween(at.x - 18, at.y - 18, at.x + 18, at.y + 18).lineBetween(at.x + 18, at.y - 18, at.x - 18, at.y + 18)
    this.goalMarks.add(cross)
  }

  /**
   * Levels 4–6: the pattern in order. Found symbols get a tick; the next one has a thick ring and
   * a small pointer under it.
   */
  private drawPattern() {
    strip(this.pattern.length).forEach((at, i) => {
      const found = i < this.step
      const current = i === this.step
      const disk = this.slot(at, current ? 0xe0a23a : found ? 0x8cc152 : 0xd9c9a8, current ? 7 : 5)
      this.goalMarks.add(this.add.image(at.x, at.y, this.symbol(this.pattern[i]!)).setScale(0.72)
        .setAlpha(found ? 0.45 : 1))
      if (found) {
        const tick = this.add.graphics().lineStyle(7, 0x4d7a2a, 0.95)
        tick.beginPath(); tick.moveTo(at.x - 16, at.y + 2); tick.lineTo(at.x - 4, at.y + 14)
        tick.lineTo(at.x + 18, at.y - 12); tick.strokePath()
        this.goalMarks.add(tick)
      }
      if (current) {
        this.goalMarks.add(this.add.triangle(at.x, at.y + 50, 0, 0, 22, 0, 11, -14, 0xe0a23a))
        if (!this.still) this.tweens.add({ targets: disk, scale: 1.1, duration: 600, ease: 'Sine.inOut', yoyo: true, repeat: -1 })
      }
    })
  }

  /** Level 1: two slots fill with a bubble as the child pops; they turn coral when too many are popped. */
  private drawPair() {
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
    const spec = this.spec()
    const want = this.pattern[this.step]
    const status = this.task === 'free'
      ? `Chơi tự do. Đã làm vỡ ${this.freePops} quả bong bóng`
      : spec.kind === 'order'
        ? this.done ? 'Đúng rồi, đúng thứ tự!'
          : `Mẫu: ${this.pattern.map(m => markNames[m]).join(', ')}. Đã đúng ${this.step} trên ${this.pattern.length} hình. ` +
            (want ? `Tìm ${markNames[want]}` : 'Gõ chuông khi xong')
        : this.done ? `Đúng rồi, ${numbers[spec.target - 2]} quả bong bóng!`
          : `Đã làm vỡ ${this.popped.size} quả. Còn ${total - this.popped.size} quả. Gõ chuông khi xong`
    const challenge = this.task === 'count'
    const state = {
      task: 'count', skill: 'counting', status,
      hinted: this.hinted, interrupted: this.interrupted, done: this.done,
      level: challenge ? this.level : undefined,
      prompt: !challenge ? undefined : this.done ? this.level === 1 ? 'bubbles.success' : 'bubbles.win' : spec.prompt,
    }
    if (!challenge) state.task = 'free'
    this.port.onState?.(state)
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
      if (this.ordered()) {
        this.follow(bubble)
        return this.publish()
      }
      this.burst(bubble)
      this.port.effect?.('pop')
      if (this.task === 'count') {
        this.popped = pop(this.popped, id, this.bubbles.length)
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

  /**
   * Ordered levels: only the next symbol pops. Any other bubble shakes and stays, so nothing is
   * lost. After two wrong taps on the same step, a ring shows one bubble with the right symbol.
   */
  private follow(bubble: Bubble) {
    if (follows(this.pattern, this.step, bubble.mark)) {
      this.burst(bubble)
      this.port.effect?.('pop')
      this.mark(bubble)
      this.step += 1
      this.misses = 0
      this.hint?.destroy()
      this.hint = undefined
      this.drawGoals()
      return
    }
    this.port.cue?.('bubbles.again')
    this.shake(bubble)
    if (complete(this.pattern, this.step)) return this.glowBell()
    this.misses += 1
    if (this.misses >= 2 && !this.hint) this.showHint()
  }

  /** A soft ring trembles around a bubble that is not next. Still under reduced motion. */
  private shake(bubble: Bubble) {
    const { x, y } = bubble.image
    const ring = this.add.circle(x, y, bubble.radius * 1.04).setStrokeStyle(6, 0xc4684e, 0.85)
    this.effects.add(ring)
    if (!this.still) this.tweens.add({ targets: ring, x: x + 10, duration: 70, yoyo: true, repeat: 3 })
    this.time.delayedCall(700, () => ring.destroy())
  }

  /** Real help: a gold ring stays on one bubble that carries the needed symbol. */
  private showHint() {
    const target = this.bubbles.find(b => !b.popped && b.mark === this.pattern[this.step])
    if (!target) return
    this.hinted = true
    this.hint = this.add.circle(target.home.x, target.home.y - 7, target.radius * 1.22)
      .setStrokeStyle(8, 0xffd76a, 0.95).setFillStyle(0xfff3b0, 0.18)
    this.effects.add(this.hint)
    if (!this.still) this.tweens.add({ targets: this.hint, scale: 1.08, duration: 700, ease: 'Sine.inOut', yoyo: true, repeat: -1 })
  }

  /** The pattern is complete: a glow on the bell says it is time to ring. */
  private glowBell() {
    const halo = this.add.ellipse(bell.x, bell.y, 194, 140, 0xffdf69, 0.3).setStrokeStyle(7, 0xfff9dd)
    this.effects.add(halo)
    if (!this.still) this.tweens.add({ targets: halo, scale: 1.12, alpha: 0.2, duration: 450, yoyo: true, repeat: 1 })
    this.time.delayedCall(1000, () => halo.destroy())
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
    const spec = this.spec()
    if (spec.kind === 'order') {
      if (complete(this.pattern, this.step)) {
        this.done = true
        this.port.cue?.('bubbles.win')
        return this.celebrate()
      }
      // Not finished yet: the next slot of the pattern keeps its ring; nothing is reset.
      this.port.cue?.('bubbles.again')
      return
    }
    if (checkCount(this.popped, spec.target, this.bubbles.length)) {
      this.done = true
      this.port.cue?.(this.level === 1 ? 'bubbles.success' : 'bubbles.win')
      return this.celebrate()
    }
    // Level 1 keeps its own retry line; later levels share the neutral "look again" line.
    this.port.cue?.(this.level === 1 ? 'bubbles.retry' : 'bubbles.again')
    if (this.popped.size > spec.target) {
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

  /** Starts a level (1–6) from free play or after a finished level. A replay gets the other layout. */
  next(level = 1) {
    if (this.task === 'count' && !this.done) return
    this.level = Number.isInteger(level) && level >= 1 && level <= levels.length ? level : 1
    const spec = this.spec()
    this.variant = this.plays[this.level - 1]!++ % spec.layouts.length
    this.task = 'count'
    this.popped = new Set()
    this.step = this.misses = 0
    this.done = this.interrupted = this.hinted = false
    this.layout()
    this.port.cue?.(spec.prompt)
    this.publish()
  }
}

export const createBubbles = (port: SessionPort) => new Bubbles(port)

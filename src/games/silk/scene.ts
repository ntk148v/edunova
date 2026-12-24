import { fitBoard } from '../boardDisplay'
import Phaser from 'phaser'
import type { Action, Controls, SessionPort } from '../../runtime/contract'
import { asset } from '../../runtime/registry'
import { preloadArt, prepareArt } from '../art'
import { clamp, distance, FREE, levelAt, paw, RANGE, shoot, solve, start, TRIO, won, type Level, type Point, type State, type Target } from './rules'

const W = 1200
const H = 720
const HIT_RADIUS = 110
const gold = 0xffd76a
const cream = 0xfffadd
const shade = 0x5e3b25

type Prop = {
  body: Phaser.GameObjects.Container
  cord: Phaser.GameObjects.Graphics
  /** The timber gate of a locked target, and the key mark on it. */
  gate?: { timber: Phaser.GameObjects.Graphics; mark: Phaser.GameObjects.Graphics }
}

/** A large golden key on a cream disc, the same on the gate and on its basket. */
function drawKey(g: Phaser.GameObjects.Graphics) {
  g.fillStyle(shade).fillCircle(0, 0, 49)
  g.fillStyle(cream).fillCircle(0, 0, 44)
  g.lineStyle(20, shade).strokeCircle(-19, 0, 14)
  g.fillStyle(shade).fillRect(-7, -10, 43, 20).fillRect(9, 0, 15, 26).fillRect(23, 0, 14, 20)
  g.lineStyle(11, gold).strokeCircle(-19, 0, 14)
  g.fillStyle(gold).fillRect(-7, -5, 39, 10).fillRect(13, 0, 7, 22).fillRect(27, 0, 6, 16)
}

/** Painted timber around a lantern. Closed leaves bar the way; open ones fold against the posts. */
function drawGate(g: Phaser.GameObjects.Graphics, open: boolean) {
  const plank = (x: number, y: number, w: number, h: number, paint = 0xb8703f) => {
    g.fillStyle(shade).fillRoundedRect(x - 3, y - 3, w + 6, h + 6, 8)
    g.fillStyle(paint).fillRoundedRect(x, y, w, h, 6)
    g.fillStyle(0xe6b276).fillRoundedRect(x + 3, y + 3, Math.max(4, w * 0.25), Math.max(4, h * 0.25), 2)
  }
  g.clear()
  if (open) {
    for (const x of [-86, -72, 58, 72]) plank(x, -78, 12, 164)
  } else {
    for (const x of [-74, -44, -14, 16, 46]) plank(x, -78, 24, 164)
    plank(-82, -56, 164, 18, 0x9c5a32)
    plank(-82, 46, 164, 18, 0x9c5a32)
  }
  plank(-106, -90, 22, 186, 0x9c5a32)
  plank(84, -90, 22, 186, 0x9c5a32)
  plank(-114, -108, 228, 26)
}

const bend = (a: Point, c: Point, b: Point, t: number): Point => ({
  x: (1 - t) ** 2 * a.x + 2 * (1 - t) * t * c.x + t ** 2 * b.x,
  y: (1 - t) ** 2 * a.y + 2 * (1 - t) * t * c.y + t ** 2 * b.y,
})
/** The control point of a swing: it dips below the lantern. */
const dip = (from: Point, lantern: Point, to: Point): Point => ({
  x: lantern.x, y: Math.min(700, Math.max(from.y, to.y) + 80),
})

class Silk extends Phaser.Scene implements Controls {
  private task: 'free' | 'rescue' = 'free'
  private level = 1
  /** The extra "three friends" challenge, outside the levels. */
  private get bonus() { return this.board === TRIO }
  /** The last blocked shot hit a locked gate; its prompt stays until a shot lands or is undone. */
  private locked = false
  private board: Level = FREE
  private state: State = start(FREE)
  private history: State[] = []
  private shots = 0
  private aim: string | null = null
  private lostAim = false
  private done = false
  private hinted = false
  private interrupted = false
  private note = ''
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)').matches
  private ground!: Phaser.GameObjects.Graphics
  private glows!: Phaser.GameObjects.Graphics
  private path!: Phaser.GameObjects.Graphics
  private rope!: Phaser.GameObjects.Graphics
  private lock!: Phaser.GameObjects.Graphics
  private hero!: Phaser.GameObjects.Container
  private layer!: Phaser.GameObjects.Container
  private rescued!: Phaser.GameObjects.Container
  private props = new Map<string, Prop>()
  private motion: Phaser.Tweens.Tween | null = null
  private fade: Phaser.Time.TimerEvent | null = null

  constructor(private port: SessionPort) { super('silk') }

  preload() {
    preloadArt(this, { backdrop: 'art/silk/river.png' })
    this.load.image('silk-hero', asset('art/silk/hero.webp'))
    this.load.image('silk-lantern', asset('art/silk/lantern.webp'))
  }

  create() {
    if (!prepareArt(this) || !this.textures.exists('silk-hero') || !this.textures.exists('silk-lantern')) {
      this.port.onError?.()
      return
    }
    fitBoard(this)
    this.add.image(0, 0, 'valley').setOrigin(0).setDisplaySize(W, H)
    this.ground = this.add.graphics().setDepth(1)
    this.glows = this.add.graphics().setDepth(2)
    this.layer = this.add.container().setDepth(3)
    this.rescued = this.add.container().setDepth(3)
    this.path = this.add.graphics().setDepth(4)
    this.rope = this.add.graphics().setDepth(5)
    const face = this.add.image(0, 0, 'silk-hero').setOrigin(0.5, 0.96)
    const scale = 192 / face.width
    face.setScale(scale)
    this.hero = this.add.container(0, 0, [this.add.ellipse(0, 0, 112, 20, shade, 0.28), face]).setDepth(6)
    this.lock = this.add.graphics().setDepth(7)
    if (!this.still) {
      this.tweens.add({ targets: face, scaleY: scale * 0.95, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' })
      this.tweens.add({ targets: this.glows, alpha: 0.8, duration: 850, yoyo: true, repeat: -1, ease: 'Sine.inOut' })
    }
    this.layout()
    this.port.onReady?.(this)
    this.port.cue?.('silk.free')
    this.publish()
  }

  /** Build the props of the current board. */
  private layout() {
    this.stop()
    this.layer.removeAll(true)
    this.props.clear()
    // Hang the longest cords first, behind the chicks and key higher up.
    const targets = [...this.board.targets].sort((a, b) => b.y - a.y)
    for (const t of targets) this.props.set(t.id, t.kind === 'lantern' ? this.lantern(t) : this.nest(t))
    this.settle()
  }

  private lantern(t: Target): Prop {
    const cord = this.add.graphics()
    cord.lineStyle(5, 0x6b3a32, 0.85).lineBetween(0, -t.y, 0, -60)
    const face = this.add.image(0, 0, 'silk-lantern')
    face.setScale(178 / face.width)
    const body = this.add.container(t.x, t.y, [cord, this.add.ellipse(10, 82, 100, 18, shade, 0.18), face])
    this.layer.add(body)
    if (!t.key) return { body, cord }
    const gate = { timber: this.add.graphics(), mark: this.add.graphics() }
    drawKey(gate.mark)
    body.add([gate.timber, gate.mark])
    return { body, cord, gate }
  }

  private nest(t: Target): Prop {
    const cord = this.add.graphics()
    cord.lineStyle(4, 0x8a5330, 0.85).lineBetween(0, -t.y, -56, 8).lineBetween(0, -t.y, 56, 8)
    const chick = this.add.image(0, -8, 'playthings', 'chick')
    chick.setScale(86 / chick.width)
    const front = this.add.image(0, 32, 'toys', 'basket')
    front.setScale(140 / front.width)
    const body = this.add.container(t.x, t.y, [cord, this.add.ellipse(0, 82, 120, 20, shade, 0.2), chick, front])
    if (this.board.targets.some(q => q.key === t.id)) {
      const tag = this.add.graphics().setPosition(0, 46)
      drawKey(tag)
      body.add(tag)
    }
    this.layer.add(body)
    return { body, cord }
  }

  private stop() {
    this.motion?.remove()
    this.motion = null
    this.fade?.remove()
    this.fade = null
    this.rope?.clear()
  }

  /** Put every picture where the rules say it is. Any running animation ends here. */
  private settle(pulling?: string) {
    this.stop()
    const { perches, goal } = this.board
    const at = perches[this.state.at]!
    this.hero.setPosition(at.x, at.y).setAngle(0)
    const g = this.ground.clear()
    for (const [id, p] of Object.entries(perches)) {
      g.fillStyle(shade, 0.22).fillEllipse(p.x, p.y + 26, 190, 36)
      g.fillStyle(0xa4683c).fillRoundedRect(p.x - 82, p.y - 2, 164, 30, 15)
      g.fillStyle(0xdca36a).fillRoundedRect(p.x - 82, p.y - 8, 164, 22, 11)
      g.fillStyle(0x8fbf5a).fillEllipse(p.x - 58, p.y - 6, 40, 14).fillEllipse(p.x + 60, p.y - 5, 34, 12)
      if (goal.kind === 'reach' && goal.perch === id && !this.done) {
        const star = Array.from({ length: 10 }, (_, i) => {
          const r = i % 2 ? 17 : 38
          const a = -Math.PI / 2 + i * Math.PI / 5
          return { x: p.x + Math.cos(a) * r, y: p.y - 70 + Math.sin(a) * r }
        })
        g.fillStyle(gold).fillPoints(star, true).lineStyle(4, cream).strokePoints(star, true)
      }
    }
    for (const t of this.board.targets) {
      const prop = this.props.get(t.id)!
      const used = this.state.used.includes(t.id)
      prop.body.setPosition(t.x, t.y).setVisible(!(used && t.kind === 'basket'))
      // A pull hides the basket's cords; undo and retry hang them again.
      prop.cord.setVisible(true)
      prop.body.setAlpha(used && this.task !== 'free' && !this.done ? 0.48 : 1)
      if (prop.gate) {
        const open = this.state.used.includes(t.key!)
        drawGate(prop.gate.timber, open)
        prop.gate.mark.setVisible(!open)
      }
    }
    this.saved(pulling)
    this.drawGlows()
    this.drawAim()
  }

  /** The rescued chicks wait on the bank. A moving basket still carries its chick. */
  private saved(pulling?: string) {
    this.rescued.removeAll(true)
    const baskets = this.board.targets.filter(t =>
      t.kind === 'basket' && t.id !== pulling && this.state.used.includes(t.id))
    baskets.forEach((_, i) => {
      const chick = this.add.image((this.bonus ? 45 : 72) + i * 72, 699, 'playthings', 'chick').setOrigin(0.5, 1)
      chick.setScale(64 / chick.width)
      this.rescued.add(chick)
    })
  }

  private drawGlows() {
    const g = this.glows.clear()
    const hand = paw(this.board.perches[this.state.at]!)
    if (!this.done && this.board.targets.some(t =>
      !this.state.used.includes(t.id) && distance(hand, t) > RANGE)) {
      // Dashed limit through the play field, centred at the same paw as the shot.
      for (let i = 0; i < 96; i++) {
        const angle = i * Math.PI / 48
        g.lineStyle(7, shade, 0.24).beginPath().arc(hand.x, hand.y, RANGE, angle, angle + 0.032).strokePath()
        g.lineStyle(4, cream, 0.94).beginPath().arc(hand.x, hand.y, RANGE, angle, angle + 0.032).strokePath()
      }
    }
    const halo = (p: Point, r: number) => {
      g.fillStyle(0xfff3b0, 0.28).fillCircle(p.x, p.y, r + 16)
      g.fillStyle(cream, 0.42).fillCircle(p.x, p.y, r)
      g.lineStyle(5, cream, 0.95).strokeCircle(p.x, p.y, r)
    }
    for (const t of this.board.targets) {
      if (this.task === 'free' || this.done) {
        if (t.kind === 'lantern' && this.state.used.includes(t.id)) halo(t, 100)
      } else if ('state' in shoot(this.board, this.state, t.id)) halo(t, 84)
    }
    // The extra challenge never gives the answer away.
    if (this.task === 'free' || this.bonus || this.done || !this.hinted) return
    const step = solve(this.board, this.state)?.[0]
    const next = this.board.targets.find(t => t.id === step)
    if (next) g.lineStyle(10, gold).strokeCircle(next.x, next.y, 102)
  }

  private dots(g: Phaser.GameObjects.Graphics, a: Point, c: Point, b: Point, upTo = 1) {
    for (let t = 0.06; t <= upTo; t += 0.06) {
      const p = bend(a, c, b, t)
      g.fillStyle(shade, 0.35).fillCircle(p.x, p.y + 3, 8)
      g.fillStyle(gold).fillCircle(p.x, p.y, 7)
    }
  }

  /** The gold lock and the dotted way the shot will move. */
  private drawAim() {
    this.lock.clear()
    const g = this.path.clear()
    if (this.aim === null) return
    const t = this.board.targets.find(q => q.id === this.aim)
    if (!t) return
    const shot = this.task === 'free' ? null : shoot(this.board, this.state, t.id)
    const r = 96
    this.lock.lineStyle(10, shot?.kind === 'far' || shot?.kind === 'locked' ? shade : gold).strokeCircle(t.x, t.y, r)
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2
      this.lock.lineBetween(t.x + Math.cos(a) * (r - 14), t.y + Math.sin(a) * (r - 14),
        t.x + Math.cos(a) * (r + 18), t.y + Math.sin(a) * (r + 18))
    }
    const from = this.board.perches[this.state.at]!
    const hand = paw(from)
    if (shot?.kind === 'swing') {
      const to = this.board.perches[shot.state.at]!
      this.dots(g, from, dip(from, t, to), to)
    } else {
      const end = this.endpoint(hand, t)
      this.dots(g, hand, { x: (hand.x + end.x) / 2, y: (hand.y + end.y) / 2 }, end)
    }
  }

  private endpoint(hand: Point, t: Point): Point {
    const d = distance(hand, t)
    if (d <= RANGE) return t
    return { x: hand.x + (t.x - hand.x) * RANGE / d, y: hand.y + (t.y - hand.y) * RANGE / d }
  }

  private thread(a: Point, b: Point, sag = 30) {
    const c = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 + sag }
    const points = Array.from({ length: 21 }, (_, i) => bend(a, c, b, i / 20))
    this.rope.clear()
    this.rope.lineStyle(10, shade, 0.22).strokePoints(points)
    this.rope.lineStyle(6, cream).strokePoints(points)
    this.rope.fillStyle(cream).fillCircle(b.x, b.y, 9)
  }

  /** The silk flies out (first third), then `move` runs, then the board settles. */
  private animate(to: Point, move?: (t: number, from: Point) => void) {
    const from = { x: this.hero.x, y: this.hero.y }
    const hand = paw(from)
    if (this.still) {
      this.thread(hand, to, 0)
      this.fade = this.time.delayedCall(600, () => this.rope.clear())
      return
    }
    this.motion = this.tweens.addCounter({
      from: 0, to: 1, duration: move ? 1100 : 600,
      onUpdate: tween => {
        const v = tween.getValue() ?? 0
        if (v < 0.3) this.thread(hand, bend(hand, hand, to, Math.min(1, v / 0.3) ** 0.5))
        else if (move) move(Phaser.Math.Easing.Sine.InOut((v - 0.3) / 0.7), from)
        else this.thread(hand, to)
      },
      onComplete: () => this.settle(),
    })
  }

  private publish() {
    const free = this.task === 'free'
    const stuck = !free && !this.done && !solve(this.board, this.state)
    const saved = this.board.targets.filter(t => t.kind === 'basket' && this.state.used.includes(t.id)).length
    const silk = this.state.silk === null ? '' : `Còn ${this.state.silk} sợi tơ`
    const count = this.bonus ? `Đã cứu ${saved} trên 3 bạn gà con` : ''
    let text = free ? 'Chơi tự do. Chọn một đèn lồng' : (this.done ? [
      'Giỏi quá, làm được rồi', count, this.bonus ? silk : '',
    ] : [
      this.bonus ? 'Cứu ba bạn' : 'Thử thách ' + this.level,
      count,
      silk,
      stuck ? 'Hết đường rồi. Chọn nút hoàn tác hoặc làm lại' : this.note,
    ]).filter(Boolean).join('. ')
    text += `. Đã bắn ${this.shots} lần`
    if (this.aim !== null) text += '. Đã ngắm'
    else if (this.lostAim) text += '. Xòe tay ngắm lại'
    this.port.onState?.({
      task: this.task, skill: 'planning', status: text,
      hinted: this.hinted, interrupted: this.interrupted, done: this.done,
      ...!free && !this.done && {
        route: { remaining: this.state.silk, canUndo: this.history.length > 0, stuck, ...this.bonus && { saved } },
      },
      ...!free && {
        ...(this.bonus ? { bonus: true } : { level: this.level }),
        prompt: this.done ? 'silk.success' : this.locked ? 'silk.locked' : this.cueId(),
      },
    })
  }

  private cueId() {
    return this.bonus ? 'silk.trio' : `silk.${this.level}`
  }

  hitTest(x: number, y: number) {
    if (this.done || x < 0 || y < 0 || x > W || y > H) return null
    const near = (p: Point) => Math.hypot(x - p.x, y - p.y)
    let target: string | null = null
    let best = HIT_RADIUS
    for (const t of this.board.targets) {
      // A rescued basket is gone. In free play every lantern stays open.
      if (this.task !== 'free' && this.state.used.includes(t.id)) continue
      if (near(t) <= best) {
        best = near(t)
        target = t.id
      }
    }
    return target
  }

  isSilkTarget(target: string) {
    return !this.done && this.board.targets.some(t => t.id === target)
  }

  isHolding() { return false }

  hover(target: string | null) {
    const aim = target !== null && this.isSilkTarget(target) ? target : null
    if (aim === this.aim) return
    this.lostAim = this.aim !== null && aim === null
    this.aim = aim
    this.drawAim()
    this.publish()
  }

  preview() {}

  dispatch(action: Action) {
    if (this.done) return
    this.aim = null
    this.lostAim = false
    if (action.kind === 'pause') this.interrupted = true
    if (action.kind === 'select') this.select(action.target)
    else this.drawAim()
    this.publish()
  }

  private select(id: string) {
    if (!this.isSilkTarget(id) && !(this.history.length && (id === 'undo' || id === 'retry'))) return this.drawAim()
    this.note = ''
    if (id === 'undo' || id === 'retry') {
      this.state = id === 'undo' ? this.history.pop()! : start(this.board)
      if (id === 'retry') this.history = []
      this.locked = false
      return this.settle()
    }
    this.settle()
    const t = this.board.targets.find(q => q.id === id)!
    if (this.task === 'free') {
      this.shots++
      this.port.effect?.('pop')
      if (!this.state.used.includes(id)) this.state = { ...this.state, used: [...this.state.used, id] }
      this.settle()
      // A playful hop on the silk, then home again.
      return this.animate(t, (v, from) => {
        const p = bend(from, { x: (from.x + t.x) / 2, y: from.y - 200 }, from, v)
        this.hero.setPosition(p.x, p.y)
        this.thread(paw(p), t)
      })
    }
    const shot = shoot(this.board, this.state, id)
    if (shot.kind === 'closed') return
    this.shots++
    this.port.effect?.('pop')
    if (shot.kind === 'far' || shot.kind === 'locked') {
      if (shot.kind === 'far') {
        this.locked = false
        this.hinted = !this.bonus
        this.note = this.bonus ? 'Tơ chưa tới. Hãy chọn đích có vòng sáng' : 'Tơ chưa tới. Hãy nhìn vòng vàng'
        this.drawGlows()
      } else {
        this.locked = true
        this.note = 'Cần chìa khóa để mở cổng!'
        this.port.cue?.('silk.locked')
      }
      const hand = paw(this.hero)
      return this.animate(this.endpoint(hand, t))
    }
    this.locked = false
    const before = this.state
    const from = this.board.perches[before.at]!
    this.history.push(before)
    this.state = shot.state
    this.done = won(this.board, this.state)
    if (!this.bonus && !this.done && !solve(this.board, this.state)) this.hinted = true
    this.settle(shot.kind === 'pull' && !this.still ? id : undefined)
    if (shot.kind === 'swing') {
      const to = this.board.perches[this.state.at]!
      if (!this.still) this.hero.setPosition(from.x, from.y)
      this.animate(t, v => {
        const p = bend(from, dip(from, t, to), to, v)
        this.hero.setPosition(p.x, p.y).setAngle(Math.sin(v * Math.PI * 2) * 14)
        this.thread(paw(p), t, 0)
      })
    } else if (shot.kind === 'pull') {
      const prop = this.props.get(id)!
      if (!this.still) prop.body.setVisible(true).setAlpha(1)
      this.animate(t, v => {
        const p = bend(t, { x: (t.x + from.x) / 2, y: Math.min(t.y, from.y) - 80 }, paw(from), v)
        prop.body.setPosition(p.x, p.y)
        // The hanging cords stay behind once the basket is off its hook.
        prop.cord.setVisible(false)
        this.thread(paw(from), p)
      })
    } else this.animate(t)
    if (this.done) {
      this.port.effect?.('bell')
      this.port.cue?.('silk.success')
      this.sparkle()
    }
  }

  private sparkle() {
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (1.05 + i * 0.11)
      const star = this.add.star(600 + Math.cos(a) * 180, 420 + Math.sin(a) * 140, 5, 11, 25, i % 2 ? gold : 0xfff3b0)
        .setStrokeStyle(3, cream).setDepth(9).setName('celebration')
      this.time.delayedCall(1900, () => star.destroy())
      if (!this.still) {
        this.tweens.add({ targets: star, x: star.x + Math.cos(a) * 110, y: star.y + Math.sin(a) * 110, angle: 80,
          alpha: 0, duration: 1400, delay: i * 50, ease: 'Quad.out' })
      }
    }
  }

  /** A fresh challenge at the level the child picked (1..6). Only from free play or a finished round. */
  next(level = 1) {
    if (this.task === 'rescue' && !this.done) return
    this.level = clamp(level)
    this.begin(levelAt(this.level))
  }

  startBonus() {
    if (this.task === 'rescue' && !this.done) return
    this.begin(TRIO)
  }

  private begin(board: Level) {
    this.task = 'rescue'
    this.board = board
    this.locked = false
    this.state = start(this.board)
    this.history = []
    this.shots = 0
    this.aim = null
    this.note = ''
    this.lostAim = this.done = this.hinted = this.interrupted = false
    for (const star of this.children.getAll('name', 'celebration')) {
      this.tweens.killTweensOf(star)
      star.destroy()
    }
    this.layout()
    this.port.cue?.(this.cueId())
    this.publish()
  }
}

export const createSilk = (port: SessionPort) => new Silk(port)

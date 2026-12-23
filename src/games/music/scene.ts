import Phaser from 'phaser'
import type { Action, Controls, SessionPort } from '../../runtime/contract'
import { prepareArt, preloadArt } from '../art'
import { clampLevel, expected, levelOf, makePattern, press, type Drum } from './rules'

type Task = 'free' | 'echo'
/** demo: Nova gõ mẫu. idle: mẫu bị tạm dừng, chờ bé chạm để nghe lại. turn: lượt của bé. */
type Phase = 'demo' | 'idle' | 'turn'

interface Pad {
  name: string
  frame: string
  color: number
  x: number
  y: number
  w: number
  h: number
  rx: number
  ry: number
  scale: number
  foot: number
  /** Scale that fits the painted frame inside the drum's tap box. */
  fit: number
  root: Phaser.GameObjects.Container
  body: Phaser.GameObjects.Image
  glow: Phaser.GameObjects.Ellipse
}

const tau = Math.PI * 2
// Nova plays only after the spoken instruction ends, so the example never sounds under the voice.
// The emergency fallback covers a voice that was stopped and never ends. The sign can start it sooner.
const VOICE_MS = 8000
const AFTER_VOICE_MS = 250
const BEAT_MS = 950
const TAIL_MS = 650
// Drums keep clear of the DOM button areas: top right (x > 940, y < 120) and bottom centre (y > 610).
const specs = [
  { name: 'Trâu', frame: 'buffalo', color: 0xf08a6c, x: 250, y: 410, w: 340, h: 320, scale: 0.8, foot: 230 },
  { name: 'Ếch', frame: 'frog', color: 0x5cbfc4, x: 600, y: 410, w: 260, h: 380, scale: 0.8, foot: 160 },
  { name: 'Gà', frame: 'chick', color: 0xf6c64a, x: 950, y: 410, w: 300, h: 380, scale: 0.8, foot: 80 },
] as const
// Bông sits on the mat in the gap between the frog's and the chick's tap areas.
const listener = { x: 767, y: 566, w: 92 }
const sign = { x: 130, y: 150, r: 90 }
const badge = { x: 412, y: 114 }
// Up to four beads keep the first spacing. Longer patterns squeeze into the same plank.
const spacing = (n: number) => n <= 4 ? 92 : 296 / (n - 1)
const beadAt = (i: number, n: number) => ({ x: 500 + i * spacing(n), y: 114 })
const beadRadius = (n: number) => Math.min(32, spacing(n) * 0.43)
// The backwards guide: a ribbon arrow under the plank, pointing from the last bead to the first.
const guide = { y: 182 }

const oval = (g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, rotation = 0) => {
  g.beginPath(); g.ellipse(x, y, rx, ry, rotation, 0, tau)
}
const band = (g: CanvasRenderingContext2D, x0: number, x1: number, stops: string[]) => {
  const fill = g.createLinearGradient(x0, 0, x1, 0)
  stops.forEach((color, i) => fill.addColorStop(i / (stops.length - 1), color))
  return fill
}

/** Round eye with a dark pupil and a bright catch light. */
function eye(g: CanvasRenderingContext2D, x: number, y: number, r: number, white = true) {
  if (white) { g.fillStyle = '#fffdf2'; oval(g, x, y, r * 1.25, r * 1.4); g.fill() }
  g.fillStyle = '#2b2630'; oval(g, x + 1, y + 2, r * 0.75, r * 0.85); g.fill()
  g.fillStyle = '#ffffff'; oval(g, x + r * 0.3, y - r * 0.3, r * 0.3, r * 0.3); g.fill()
}

class Music extends Phaser.Scene implements Controls {
  private task: Task = 'free'
  private phase: Phase = 'turn'
  private level = 1
  private pattern: Drum[] = []
  /** The order the child plays: the example, or the example backwards. */
  private order: Drum[] = []
  private step = 0
  private lit = 0
  private taps = 0
  private hinted = false
  private done = false
  private interrupted = false
  private gone = false
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)').matches
  private pads: Pad[] = []
  private demo: Phaser.Time.TimerEvent[] = []
  private cueToken = 0
  private waiting = false
  // The first passive example of a round: no tap, no hint and no replay yet.
  private fresh = false
  // That example was lost with the hand. Only the sign can start a new, clean round.
  private abandoned = false
  private board!: Phaser.GameObjects.Container
  private beads!: Phaser.GameObjects.Container
  private cursor!: Phaser.GameObjects.Arc
  private arrow!: Phaser.GameObjects.Container
  private back!: Phaser.GameObjects.Container
  private turnIcon!: Phaser.GameObjects.Image
  private replay!: Phaser.GameObjects.Container
  private effects!: Phaser.GameObjects.Container

  constructor(private port: SessionPort) { super('music') }

  preload() {
    preloadArt(this)
  }

  create() {
    if (!prepareArt(this)) {
      this.port.onError?.()
      return
    }
    this.events.once(Phaser.Scenes.Events.DESTROY, () => { this.gone = true })
    this.paintNote()
    this.paintIcons()
    this.paintSign()
    this.scenery()
    this.pads = specs.map((spec, i) => this.makePad(spec, i))
    this.makeBoard()
    this.effects = this.add.container().setDepth(9)
    this.refresh()
    this.port.onReady?.(this)
    this.port.cue?.('music.free')
    this.publish()
  }

  // ---------- art ----------

  /** White music note with a brown outline, so a tint gives each drum its own colour. */
  private paintNote() {
    const t = this.textures.createCanvas('note', 64, 84)!
    const g = t.getContext()
    g.lineJoin = 'round'
    g.beginPath()
    g.ellipse(22, 66, 17, 12, -0.4, 0, tau)
    g.rect(32, 10, 7, 56)
    g.moveTo(39, 10); g.quadraticCurveTo(58, 22, 54, 42); g.quadraticCurveTo(50, 30, 39, 28)
    g.strokeStyle = '#5e3b25'; g.lineWidth = 6; g.stroke()
    g.fillStyle = '#ffffff'; g.fill()
    t.refresh()
  }

  /** Turn icons: an eye while Nova plays, a pointing hand for the child's turn. */
  private paintIcons() {
    const look = this.textures.createCanvas('icon-look', 96, 96)!
    let g = look.getContext()
    g.fillStyle = '#fffdf2'; g.strokeStyle = '#5e3b25'; g.lineWidth = 5
    g.beginPath(); g.moveTo(10, 48); g.quadraticCurveTo(48, 8, 86, 48); g.quadraticCurveTo(48, 88, 10, 48)
    g.fill(); g.stroke()
    g.fillStyle = '#2a9aa0'; oval(g, 48, 48, 18, 18); g.fill()
    eye(g, 48, 48, 11, false)
    look.refresh()
    const hand = this.textures.createCanvas('icon-hand', 96, 96)!
    g = hand.getContext()
    g.fillStyle = '#ffd9b8'; g.strokeStyle = '#5e3b25'; g.lineWidth = 5; g.lineJoin = 'round'
    g.beginPath()
    g.roundRect(40, 8, 18, 50, 9)
    g.roundRect(26, 40, 46, 46, 16)
    g.roundRect(12, 46, 26, 16, 8)
    g.stroke(); g.fill()
    g.fillStyle = '#f08a6c'; oval(g, 49, 16, 5, 5); g.fill()
    hand.refresh()
  }

  /** Round paper card on a light wooden stake, with a speaker: tap it to hear the example again. */
  private paintSign() {
    const t = this.textures.createCanvas('sign', 180, 240)!
    const g = t.getContext()
    g.fillStyle = band(g, 80, 100, ['#a8733f', '#d6a56c', '#a8733f'])
    g.beginPath(); g.roundRect(80, 120, 20, 116, 8); g.fill()
    g.fillStyle = 'rgba(94,59,37,0.16)'; oval(g, 92, 90, 74, 74); g.fill()
    const paper = g.createRadialGradient(76, 70, 8, 90, 84, 74)
    paper.addColorStop(0, '#fffdf6'); paper.addColorStop(1, '#fbeed4')
    g.fillStyle = paper; oval(g, 90, 84, 72, 72); g.fill()
    g.strokeStyle = '#e6cfa6'; g.lineWidth = 5; oval(g, 90, 84, 72, 72); g.stroke()
    g.strokeStyle = 'rgba(230,207,166,0.7)'; g.lineWidth = 2; oval(g, 90, 84, 61, 61); g.stroke()
    g.fillStyle = '#1f6f73'; g.strokeStyle = '#1f6f73'; g.lineJoin = 'round'; g.lineCap = 'round'
    g.beginPath(); g.moveTo(48, 72); g.lineTo(64, 72); g.lineTo(86, 52); g.lineTo(86, 116); g.lineTo(64, 96); g.lineTo(48, 96)
    g.closePath(); g.fill()
    g.lineWidth = 7
    for (const r of [16, 32]) { g.beginPath(); g.arc(92, 84, r, -0.8, 0.8); g.stroke() }
    t.refresh()
  }

  /** The picnic valley and gingham mat, with Bông listening between the frog and the chick. */
  private scenery() {
    this.add.image(600, 360, 'valley').setDisplaySize(1280, 720)
    this.add.image(600, 566, 'toys', 'mat').setDisplaySize(1140, 330)
    const bong = this.add.image(listener.x, listener.y, 'toys', 'bong').setOrigin(0.5, 1).setFlipX(true)
    bong.setScale(listener.w / bong.width).setDepth(3)
    this.add.ellipse(listener.x, listener.y - 4, listener.w * 0.9, listener.w * 0.2, 0x67381e, 0.22).setDepth(2)
    if (!this.still) this.tweens.add({ targets: bong, y: listener.y - 5, duration: 1200, yoyo: true, repeat: -1, ease: 'Sine.inOut' })
  }

  private makePad(spec: typeof specs[number], i: number): Pad {
    const height = spec.h * spec.scale
    const root = this.add.container(spec.x, spec.y).setDepth(5)
    root.add(this.add.ellipse(0, height / 2 - 6, spec.foot, spec.foot * 0.2, 0x67381e, 0.24))
    const glow = this.add.ellipse(0, 0, spec.w * spec.scale + 70, height + 50, 0xffdf69, 0.5)
      .setStrokeStyle(8, 0xfff6c8).setVisible(false)
    const body = this.add.image(0, height / 2, 'playthings', spec.frame).setOrigin(0.5, 1)
    const fit = Math.min(spec.w * spec.scale / body.width, height / body.height)
    root.add([glow, body.setScale(fit)])
    const pad = { ...spec, fit, rx: spec.w * spec.scale / 2 + 12, ry: height / 2 + 12, root, body, glow }
    this.idle(pad, i)
    return pad
  }

  /** Plank across the top: whose turn it is, and one bead per step of the pattern. */
  private makeBoard() {
    this.board = this.add.container().setDepth(6)
    const plank = this.add.graphics()
    plank.fillStyle(0x5e3b25, 0.14).fillRoundedRect(360, 78, 480, 88, 44)
    plank.fillStyle(0xfffaf0, 0.96).fillRoundedRect(356, 70, 480, 88, 44)
    plank.lineStyle(4, 0xe6cfa6, 1).strokeRoundedRect(356, 70, 480, 88, 44)
    plank.fillStyle(0xfff1cf, 1).fillCircle(badge.x, badge.y, 40)
    plank.lineStyle(5, 0xf2b33a, 1).strokeCircle(badge.x, badge.y, 40)
    this.turnIcon = this.add.image(badge.x, badge.y, 'icon-look').setScale(0.78)
    this.beads = this.add.container()
    this.cursor = this.add.circle(0, 0, 38).setStrokeStyle(6, 0xf2a93a).setVisible(false)
    this.board.add([plank, this.turnIcon, this.beads, this.cursor])
    // The container carries the position. Only the inner triangle bobs.
    const point = this.add.triangle(0, 0, -26, 0, 26, 0, 0, 34, 0xf6c64a).setStrokeStyle(5, 0xfffdf2)
    this.arrow = this.add.container(0, 0, [point]).setDepth(8).setVisible(false)
    // Drawn around its own centre: a shadowed ribbon with the head on the left.
    const tip = this.add.graphics()
    tip.fillStyle(0x5e3b25, 0.16).fillRoundedRect(-120, -6, 280, 22, 11).fillTriangle(-166, 5, -120, -25, -120, 35)
    tip.lineStyle(5, 0xfffdf2, 1).strokeRoundedRect(-124, -11, 280, 22, 11).strokeTriangle(-170, 0, -124, -30, -124, 30)
    tip.fillStyle(0xf2a93a, 1).fillRoundedRect(-124, -11, 280, 22, 11).fillTriangle(-170, 0, -124, -30, -124, 30)
    this.back = this.add.container(0, guide.y, [tip]).setDepth(6).setVisible(false)
    this.replay = this.add.container(sign.x, sign.y + 34, [
      this.add.ellipse(0, 112, 90, 18, 0x5e3b25, 0.22),
      this.add.image(0, 0, 'sign').setScale(0.95),
    ]).setDepth(6)
    if (!this.still) {
      this.tweens.add({ targets: this.cursor, scale: 1.12, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.inOut' })
      this.tweens.add({ targets: point, y: 14, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.inOut' })
      this.tweens.add({ targets: tip, x: -18, duration: 640, yoyo: true, repeat: -1, ease: 'Sine.inOut' })
    }
  }

  // ---------- motion ----------

  /** Gentle breathing so the drums feel alive. Off with reduced motion. */
  private idle(pad: Pad, i: number) {
    const height = pad.h * pad.scale
    this.tweens.killTweensOf(pad.body)
    pad.body.setPosition(0, height / 2).setScale(pad.fit).setAngle(0)
    if (this.still) return
    this.tweens.add({ targets: pad.body, y: height / 2 - 6, duration: 1300 + 160 * i, yoyo: true, repeat: -1, ease: 'Sine.inOut' })
  }

  /** A hit drum squashes, rings out and sends up two notes in its colour. */
  private strike(drum: Drum) {
    const pad = this.pads[drum]!
    if (!this.gone) this.port.note?.(drum)
    const ring = this.add.ellipse(pad.x, pad.y - 40, pad.rx * 1.5, pad.ry * 0.7).setStrokeStyle(7, pad.color, 0.9)
    const notes = [-1, 1].map(side => this.add.image(pad.x + side * 54, pad.y - pad.ry + 30, 'note')
      .setTint(pad.color).setScale(0.75).setAngle(side * 10))
    this.effects.add([ring, ...notes])
    if (this.still) {
      this.time.delayedCall(500, () => { ring.destroy(); notes.forEach(n => n.destroy()) })
      return
    }
    this.tweens.add({ targets: pad.body, scaleY: pad.fit * 0.88, scaleX: pad.fit * 1.06, duration: 110,
      yoyo: true, ease: 'Quad.out' })
    this.tweens.add({ targets: ring, scale: 1.3, alpha: 0, duration: 520, ease: 'Quad.out', onComplete: () => ring.destroy() })
    notes.forEach((n, k) => this.tweens.add({ targets: n, y: n.y - 110, x: n.x + (k ? 26 : -26), alpha: 0,
      duration: 900, ease: 'Quad.out', onComplete: () => n.destroy() }))
  }

  /** A wrong drum shakes its head. The help glow then shows the right one. */
  private shake(drum: Drum) {
    if (this.still) return
    const { body } = this.pads[drum]!
    this.tweens.add({ targets: body, angle: 6, duration: 90, yoyo: true, repeat: 2, onComplete: () => body.setAngle(0) })
  }

  private celebrate() {
    this.pads.forEach((pad, i) => {
      for (const side of [-1, 1]) {
        const star = this.add.star(pad.x + side * 70, pad.y - pad.ry + 40, 5, 12, 26, 0xffc036).setStrokeStyle(4, 0xfff7d6)
        this.effects.add(star)
        if (!this.still) this.tweens.add({ targets: star, y: star.y - 90, angle: side * 60, alpha: 0.2,
          duration: 1000, delay: 120 * i, ease: 'Quad.out' })
        this.time.delayedCall(1900, () => star.destroy())
      }
      if (!this.still) this.tweens.add({ targets: pad.root, y: pad.y - 26, duration: 200, delay: 140 * i,
        yoyo: true, repeat: 1, ease: 'Quad.out' })
    })
  }

  // ---------- board ----------

  /** Redraw the plank, the beads, glows and the help arrow from the current state. */
  private refresh() {
    const echo = this.task === 'echo'
    const turn = echo && this.phase === 'turn' && !this.done
    const helping = turn && this.hinted
    const { reverse } = levelOf(this.level)
    const n = this.pattern.length
    const r = beadRadius(n)
    // The finished board hides, so the top-right Chơi lại never covers it.
    this.board.setVisible(echo && !this.done)
    this.replay.setVisible(echo).setAlpha(this.phase === 'demo' && !this.waiting && !this.done ? 0.55 : 1)
    this.turnIcon.setTexture(echo && this.phase !== 'turn' ? 'icon-look' : 'icon-hand')
    this.beads.removeAll(true)
    const shown = this.done ? n : this.phase === 'demo' ? this.lit : this.phase === 'turn' ? this.step : 0
    // Nova always plays left to right. Backwards, the child fills the beads from the right end.
    const backwards = reverse && this.phase === 'turn' && !this.done
    this.pattern.forEach((drum, i) => {
      const { x, y } = beadAt(i, n)
      const filled = backwards ? i >= n - shown : i < shown
      this.beads.add(this.add.circle(x, y, r, 0xfff6e2).setStrokeStyle(5, filled ? this.pads[drum]!.color : 0xe0cba4))
      if (filled || helping) {
        const icon = this.add.image(x, y + 2, 'playthings', this.pads[drum]!.frame).setAlpha(filled ? 1 : 0.4)
        this.beads.add(icon.setScale(r * 1.62 / Math.max(icon.width, icon.height)))
      } else this.beads.add(this.add.circle(x, y, 8, 0xe0cba4))
    })
    const at = beadAt(backwards ? n - 1 - this.step : this.step, n)
    this.cursor.setVisible(turn).setRadius(r + 6).setPosition(at.x, at.y)
    // The arrow spans the beads and points left, so "start at the end" needs no words.
    this.back.setVisible(echo && reverse && !this.done && this.phase !== 'demo')
      .setX((beadAt(0, n).x + beadAt(n - 1, n).x) / 2 + 10)
    const target = helping ? this.order[this.step] : undefined
    this.pads.forEach((pad, i) => {
      const playing = echo && this.phase === 'demo' && this.lit > 0 && this.pattern[this.lit - 1] === i && !this.done
      pad.glow.setVisible(playing || target === i)
      pad.root.setAlpha(echo && this.phase === 'demo' && !playing && !this.done ? 0.72 : 1)
    })
    // Help points at the right drum. After a pause, the arrow invites a tap on the sign to hear the example again.
    const idle = echo && this.phase === 'idle' && !this.done
    this.arrow.setVisible(target !== undefined || idle)
    if (target !== undefined) {
      const pad = this.pads[target]!
      this.arrow.setPosition(pad.x, pad.y - pad.ry - 38)
    } else if (idle) this.arrow.setPosition(sign.x + 96, sign.y - 30).setAngle(90)
    if (!idle) this.arrow.setAngle(0)
  }

  private names(pattern: readonly Drum[]) {
    return pattern.map(drum => this.pads[drum]!.name).join(', ')
  }

  private publish() {
    const total = this.pattern.length
    const { reverse } = levelOf(this.level)
    const status = this.task === 'free'
      ? `Chơi tự do. Đã gõ ${this.taps} tiếng trống`
      : this.done ? `Đúng rồi! Con đã gõ lại đủ ${total} tiếng: ${this.names(this.pattern)}`
        : this.phase === 'demo' ? `Nghe mẫu ${total} tiếng: ${this.names(this.pattern)}`
          : this.abandoned ? 'Lượt nghe đã dừng. Chạm vào loa để bắt đầu lượt mới'
          : this.phase === 'idle' ? 'Mẫu đang dừng. Chạm vào loa hoặc một chiếc trống để nghe lại'
            : `${this.hinted ? `Gợi ý: gõ trống ${this.pads[this.order[this.step]!]!.name} đang sáng. ` : ''}`
              + `Lượt của con: gõ ${reverse ? 'ngược từ cuối về đầu: ' : ''}${this.names(this.order)}. Đã gõ ${this.step}/${total}`
    const echo = this.task === 'echo'
    this.port.onState?.({
      task: this.task, skill: 'listening', status,
      hinted: this.hinted, interrupted: this.interrupted, done: this.done,
      ...echo && { level: this.level },
      ...echo && !this.done && { prompt: reverse ? 'music.reverse' : 'music.echo' },
    })
  }

  // ---------- flow ----------

  private stopDemo() {
    this.cueToken += 1
    this.waiting = false
    this.demo.forEach(event => event.remove(false))
    this.demo = []
  }

  /** Speak the challenge, then play the example once the voice ends (or after the fallback). */
  private announce() {
    this.stopDemo()
    this.phase = 'demo'
    this.step = this.lit = 0
    const token = this.cueToken
    this.waiting = true
    // Backwards levels add a second instruction after the first one.
    const cues = levelOf(this.level).reverse ? ['music.echo', 'music.reverse'] : ['music.echo']
    const speak = (k: number) => {
      // A pause, a new round or an exit cancels a late end of the voice.
      if (token !== this.cueToken || this.gone) return
      if (k === cues.length) return this.playDemo(AFTER_VOICE_MS)
      let moved = false
      const on = () => { if (!moved) { moved = true; speak(k + 1) } }
      this.demo.push(this.time.delayedCall(VOICE_MS, on))
      this.port.cue?.(cues[k]!, on)
    }
    this.refresh()
    this.publish()
    speak(0)
  }

  /** Nova plays the pattern, one lit drum and one bead per beat, then hands the turn to the child. */
  private playDemo(wait: number) {
    this.stopDemo()
    this.phase = 'demo'
    this.step = this.lit = 0
    this.pattern.forEach((drum, i) => {
      this.demo.push(this.time.delayedCall(wait + i * BEAT_MS, () => {
        this.lit = i + 1
        this.strike(drum)
        this.refresh()
      }))
    })
    this.demo.push(this.time.delayedCall(wait + this.pattern.length * BEAT_MS + TAIL_MS, () => {
      this.demo = []
      this.fresh = false
      this.phase = 'turn'
      this.lit = 0
      this.refresh()
      this.publish()
    }))
    this.refresh()
    this.publish()
  }

  hitTest(x: number, y: number) {
    if (this.done || x < 0 || y < 0 || x > 1200 || y > 720) return null
    const near = Math.hypot(x - sign.x, y - sign.y) <= sign.r
    if (this.abandoned) return near ? 'replay' : null
    if (this.task === 'echo' && this.phase === 'demo') return this.waiting && near ? 'replay' : null
    if (this.task === 'echo' && near) return 'replay'
    let best = Infinity
    let target: string | null = null
    this.pads.forEach((pad, i) => {
      const d = ((x - pad.x) / pad.rx) ** 2 + ((y - pad.y) / pad.ry) ** 2
      if (d <= 1 && d < best) {
        best = d
        target = 'drum-' + i
      }
    })
    return target
  }

  /** A pointing fingertip plays a drum or the sign at once, without a hold. */
  isTappable(target: string) { return target === 'replay' || target.startsWith('drum-') }

  isHolding() { return false }

  preview() {}

  dispatch(action: Action) {
    if (this.done) return
    if (action.kind === 'pause') {
      this.interrupted = true
      // Pausing during the example never leaves the round stuck: it waits for a tap to play again.
      if (this.task === 'echo' && this.phase === 'demo') {
        this.stopDemo()
        this.phase = 'idle'
        this.lit = 0
        // A hand lost while only listening to the first example drops that round, unscored.
        if (this.fresh && 'reason' in action && action.reason === 'lost') this.abandoned = true
        this.refresh()
      }
      this.fresh = false
      return this.publish()
    }
    if (action.kind !== 'select') return
    if (this.abandoned) {
      if (action.target === 'replay') this.restart()
      return
    }
    if (this.task === 'echo') this.fresh = false
    if (this.task === 'echo' && this.phase === 'demo' && !(this.waiting && action.target === 'replay')) return
    if (action.target === 'replay') {
      if (this.task === 'echo') this.playDemo(300)
      return
    }
    const drum = Number(/^drum-([012])$/.exec(action.target)?.[1] ?? NaN)
    if (!Number.isInteger(drum)) return
    const hit = drum as Drum
    if (this.task === 'free') {
      this.taps += 1
      this.strike(hit)
      return this.publish()
    }
    if (this.phase === 'idle') return this.playDemo(300)
    this.strike(hit)
    const result = press(this.order, this.step, hit)
    if (result === 'wrong') {
      this.hinted = true
      this.shake(hit)
      this.port.cue?.('music.retry')
    } else {
      this.step += 1
      if (result === 'complete') {
        this.done = true
        this.port.cue?.('music.success')
        this.celebrate()
      }
    }
    this.refresh()
    this.publish()
  }

  /** A new pattern at the same level with clean flags, so the child can still earn the star. */
  private restart() {
    this.deal()
    this.hinted = this.interrupted = this.abandoned = false
    this.fresh = true
    this.playDemo(300)
  }

  /** A new pattern for the current level, never the same as the previous one. */
  private deal() {
    const { length, reverse } = levelOf(this.level)
    this.pattern = makePattern(length, Math.random, { reverse, avoid: this.pattern })
    this.order = expected(this.pattern, reverse)
  }

  next(level = 1) {
    if (this.task !== 'free' && !this.done) return
    this.level = clampLevel(level)
    this.task = 'echo'
    this.stopDemo()
    this.effects.removeAll(true)
    this.pads.forEach((pad, i) => {
      this.tweens.killTweensOf(pad.root)
      pad.root.setY(pad.y)
      this.idle(pad, i)
    })
    this.deal()
    this.hinted = this.done = this.interrupted = this.abandoned = false
    this.fresh = true
    this.announce()
  }
}

export const createMusic = (port: SessionPort) => new Music(port)

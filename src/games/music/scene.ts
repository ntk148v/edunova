import Phaser from 'phaser'
import type { Action, Controls, SessionPort } from '../../runtime/contract'
import { asset } from '../../runtime/registry'
import { makePattern, MIN_LENGTH, nextLength, press, type Drum } from './rules'

type Task = 'free' | 'echo'
/** demo: Nova gõ mẫu. idle: mẫu bị tạm dừng, chờ bé chạm để nghe lại. turn: lượt của bé. */
type Phase = 'demo' | 'idle' | 'turn'

interface Pad {
  name: string
  color: number
  x: number
  y: number
  w: number
  h: number
  rx: number
  ry: number
  scale: number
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
  { name: 'Trâu', color: 0xf08a6c, x: 250, y: 410, w: 340, h: 320, scale: 0.8 },
  { name: 'Ếch', color: 0x5cbfc4, x: 600, y: 410, w: 260, h: 380, scale: 0.8 },
  { name: 'Gà', color: 0xf6c64a, x: 950, y: 410, w: 300, h: 380, scale: 0.8 },
] as const
const sign = { x: 130, y: 150, r: 90 }
const badge = { x: 412, y: 114 }
const beadAt = (i: number) => ({ x: 500 + i * 92, y: 114 })

const oval = (g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, rotation = 0) => {
  g.beginPath(); g.ellipse(x, y, rx, ry, rotation, 0, tau)
}
const round = (g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  g.beginPath(); g.roundRect(x, y, w, h, r)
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

function cheeks(g: CanvasRenderingContext2D, x: number, y: number, gap: number, r: number) {
  g.fillStyle = 'rgba(255,128,128,0.5)'
  oval(g, x - gap, y, r, r * 0.7); g.fill()
  oval(g, x + gap, y, r, r * 0.7); g.fill()
}

class Music extends Phaser.Scene implements Controls {
  private task: Task = 'free'
  private phase: Phase = 'turn'
  private length = MIN_LENGTH
  private pattern: Drum[] = []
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
  private turnIcon!: Phaser.GameObjects.Image
  private replay!: Phaser.GameObjects.Container
  private effects!: Phaser.GameObjects.Container

  constructor(private port: SessionPort) { super('music') }

  preload() {
    this.load.image('valley', asset('art/common/valley.png'))
  }

  create() {
    if (!this.textures.exists('valley')) {
      this.port.onError?.()
      return
    }
    this.events.once(Phaser.Scenes.Events.DESTROY, () => { this.gone = true })
    this.paintBuffalo()
    this.paintFrog()
    this.paintChick()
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

  /** Big wide drum in coral lacquer with a bronze-drum star on its head and a buffalo face. */
  private paintBuffalo() {
    const t = this.textures.createCanvas('drum-0', 340, 320)!
    const g = t.getContext()
    g.fillStyle = '#7a4326'
    for (const x of [74, 170, 266]) { round(g, x - 13, 246, 26, 68, 11); g.fill() }
    g.fillStyle = band(g, 26, 314, ['#a63a26', '#f08a6c', '#ffb898', '#f08a6c', '#a63a26'])
    g.beginPath(); g.moveTo(30, 92); g.quadraticCurveTo(8, 180, 44, 262)
    g.ellipse(170, 262, 126, 28, 0, Math.PI, 0, true)
    g.quadraticCurveTo(332, 180, 310, 92); g.closePath(); g.fill()
    g.strokeStyle = '#7a2e1e'; g.lineWidth = 8
    g.beginPath(); g.ellipse(170, 258, 128, 28, 0, Math.PI * 0.95, Math.PI * 0.05, true); g.stroke()
    for (const [cy, rx, ry] of [[104, 138, 32], [246, 126, 28]] as const) {
      for (let k = 1; k < 14; k++) {
        const a = k / 14 * Math.PI
        const x = 170 + Math.cos(a) * rx * 0.97, y = cy + Math.sin(a) * ry
        g.fillStyle = '#c98a1c'; oval(g, x, y, 6, 6); g.fill()
        g.fillStyle = '#ffe9a0'; oval(g, x - 1.5, y - 1.5, 2.6, 2.6); g.fill()
      }
    }
    const head = g.createRadialGradient(150, 82, 8, 170, 92, 140)
    head.addColorStop(0, '#fffaea'); head.addColorStop(1, '#ecd09a')
    g.fillStyle = head; oval(g, 170, 92, 140, 33); g.fill()
    g.strokeStyle = '#7a2e1e'; g.lineWidth = 7; oval(g, 170, 92, 140, 33); g.stroke()
    g.strokeStyle = 'rgba(201,138,28,0.6)'; g.lineWidth = 3
    for (const s of [0.78, 0.55]) { oval(g, 170, 92, 140 * s, 33 * s); g.stroke() }
    g.fillStyle = '#f6b73c'; g.beginPath()
    for (let k = 0; k < 24; k++) {
      const a = k / 24 * tau, r = k % 2 ? 0.3 : 1
      g.lineTo(170 + Math.cos(a) * 46 * r, 92 + Math.sin(a) * 11 * r)
    }
    g.closePath(); g.fill()
    // Buffalo face.
    g.lineCap = 'round'
    for (const side of [-1, 1]) {
      g.strokeStyle = '#4c4038'; g.lineWidth = 17
      g.beginPath(); g.moveTo(170 + side * 36, 146); g.quadraticCurveTo(170 + side * 96, 140, 170 + side * 84, 104); g.stroke()
      g.strokeStyle = '#b8a894'; g.lineWidth = 6
      g.beginPath(); g.moveTo(170 + side * 40, 142); g.quadraticCurveTo(170 + side * 90, 136, 170 + side * 82, 110); g.stroke()
      g.fillStyle = '#5f6d79'; oval(g, 170 + side * 60, 166, 22, 11, side * 0.4); g.fill()
      g.fillStyle = '#f2b7a6'; oval(g, 170 + side * 60, 166, 12, 5, side * 0.4); g.fill()
    }
    const face = g.createRadialGradient(160, 160, 6, 170, 178, 58)
    face.addColorStop(0, '#9aa7b2'); face.addColorStop(1, '#5a6874')
    g.fillStyle = face; oval(g, 170, 180, 50, 46); g.fill()
    g.fillStyle = '#f4bcaa'; oval(g, 170, 206, 34, 21); g.fill()
    g.fillStyle = '#8a4b4b'; oval(g, 158, 205, 4.5, 6.5); g.fill(); oval(g, 182, 205, 4.5, 6.5); g.fill()
    eye(g, 151, 170, 9); eye(g, 189, 170, 9)
    cheeks(g, 170, 190, 38, 9)
    g.fillStyle = '#46525d'
    for (const x of [160, 170, 180]) { oval(g, x, 136, 7, 6); g.fill() }
    t.refresh()
  }

  /** Tall teal drum with cream lacing and a smiling frog face. */
  private paintFrog() {
    const t = this.textures.createCanvas('drum-1', 260, 380)!
    const g = t.getContext()
    g.fillStyle = '#7a4326'
    for (const x of [80, 180]) { round(g, x - 16, 340, 32, 34, 12); g.fill() }
    g.fillStyle = band(g, 30, 230, ['#17767e', '#5cbfc4', '#b2ece6', '#5cbfc4', '#126169'])
    g.beginPath(); g.moveTo(34, 80); g.quadraticCurveTo(54, 215, 42, 348)
    g.ellipse(130, 348, 88, 20, 0, Math.PI, 0, true)
    g.quadraticCurveTo(206, 215, 226, 80); g.closePath(); g.fill()
    g.strokeStyle = '#126169'; g.lineWidth = 10
    g.beginPath(); g.ellipse(130, 252, 93, 20, 0, Math.PI * 0.97, Math.PI * 0.03, true); g.stroke()
    g.beginPath(); g.ellipse(130, 344, 88, 20, 0, Math.PI * 0.97, Math.PI * 0.03, true); g.stroke()
    g.strokeStyle = '#fff4d6'; g.lineWidth = 4; g.lineJoin = 'round'
    g.beginPath()
    for (let k = 0; k <= 8; k++) g.lineTo(52 + k * 19.5, (k % 2 ? 336 : 268) + Math.sin(k / 8 * Math.PI) * 8)
    g.stroke()
    const head = g.createRadialGradient(112, 72, 6, 130, 80, 96)
    head.addColorStop(0, '#fffaea'); head.addColorStop(1, '#e8cf9c')
    g.fillStyle = head; oval(g, 130, 80, 96, 24); g.fill()
    g.strokeStyle = '#126169'; g.lineWidth = 7; oval(g, 130, 80, 96, 24); g.stroke()
    g.fillStyle = '#f59bb0'
    for (let k = 0; k < 5; k++) { oval(g, 130 + Math.cos(k / 5 * tau) * 12, 80 + Math.sin(k / 5 * tau) * 4, 9, 4, k / 5 * tau); g.fill() }
    g.fillStyle = '#ffe27a'; oval(g, 130, 80, 5, 3); g.fill()
    // Frog face.
    const skin = g.createRadialGradient(120, 160, 8, 130, 178, 80)
    skin.addColorStop(0, '#a6e08a'); skin.addColorStop(1, '#4f9e48')
    for (const side of [-1, 1]) { g.fillStyle = skin; oval(g, 130 + side * 34, 130, 26, 24); g.fill() }
    g.fillStyle = skin; oval(g, 130, 180, 72, 50); g.fill()
    eye(g, 96, 128, 14); eye(g, 164, 128, 14)
    g.strokeStyle = '#2f6b34'; g.lineWidth = 5; g.lineCap = 'round'
    g.beginPath(); g.moveTo(92, 184); g.quadraticCurveTo(130, 220, 168, 184); g.stroke()
    g.fillStyle = '#2f6b34'; oval(g, 120, 162, 3, 2); g.fill(); oval(g, 140, 162, 3, 2); g.fill()
    cheeks(g, 130, 194, 48, 11)
    t.refresh()
  }

  /** Round yellow rattle drum on a handle, beads on strings and a chick face. */
  private paintChick() {
    const t = this.textures.createCanvas('drum-2', 300, 380)!
    const g = t.getContext()
    g.fillStyle = band(g, 138, 162, ['#7a4326', '#c48650', '#7a4326'])
    round(g, 138, 236, 24, 136, 12); g.fill()
    g.lineCap = 'round'
    for (const side of [-1, 1]) {
      g.strokeStyle = '#7a4326'; g.lineWidth = 3
      g.beginPath(); g.moveTo(150 + side * 104, 152); g.quadraticCurveTo(150 + side * 132, 170, 150 + side * 120, 214); g.stroke()
      const bead = g.createRadialGradient(150 + side * 120 - 5, 214, 2, 150 + side * 120, 220, 17)
      bead.addColorStop(0, '#ffc2ad'); bead.addColorStop(1, '#d9573d')
      g.fillStyle = bead; oval(g, 150 + side * 120, 222, 16, 16); g.fill()
    }
    g.fillStyle = '#e8553f'
    for (const [x, y, r] of [[128, 50, 16], [150, 40, 19], [172, 50, 16]] as const) { oval(g, x, y, r, r); g.fill() }
    g.fillStyle = '#c4801a'; oval(g, 156, 158, 106, 106); g.fill()
    const rim = g.createRadialGradient(126, 120, 10, 150, 150, 108)
    rim.addColorStop(0, '#fff0a8'); rim.addColorStop(0.6, '#f6c64a'); rim.addColorStop(1, '#df9f24')
    g.fillStyle = rim; oval(g, 150, 150, 106, 106); g.fill()
    g.strokeStyle = '#b5761a'; g.lineWidth = 6; oval(g, 150, 150, 106, 106); g.stroke()
    const skin = g.createRadialGradient(134, 128, 6, 150, 150, 84)
    skin.addColorStop(0, '#fffdf0'); skin.addColorStop(1, '#ffe6a0')
    g.fillStyle = skin; oval(g, 150, 150, 82, 82); g.fill()
    g.strokeStyle = '#d9a33a'; g.lineWidth = 3; oval(g, 150, 150, 82, 82); g.stroke()
    // Chick face.
    g.strokeStyle = '#f2b33a'; g.lineWidth = 5
    g.beginPath(); g.moveTo(146, 84); g.quadraticCurveTo(140, 70, 152, 66); g.stroke()
    g.beginPath(); g.moveTo(156, 84); g.quadraticCurveTo(162, 72, 172, 74); g.stroke()
    eye(g, 122, 140, 10, false); eye(g, 178, 140, 10, false)
    g.fillStyle = '#f39a2b'; g.strokeStyle = '#d27417'; g.lineWidth = 3; g.lineJoin = 'round'
    g.beginPath(); g.moveTo(134, 160); g.lineTo(166, 160); g.lineTo(150, 184); g.closePath(); g.fill(); g.stroke()
    g.beginPath(); g.moveTo(136, 161); g.lineTo(164, 161); g.stroke()
    cheeks(g, 150, 168, 46, 12)
    g.fillStyle = '#f6c64a'
    for (const side of [-1, 1]) { oval(g, 150 + side * 70, 196, 18, 11, side * -0.6); g.fill() }
    t.refresh()
  }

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

  /** Round tree-slice sign on a post, with a speaker: tap it to hear the example again. */
  private paintSign() {
    const t = this.textures.createCanvas('sign', 180, 240)!
    const g = t.getContext()
    g.fillStyle = band(g, 78, 102, ['#6b3a20', '#a8693a', '#6b3a20'])
    round(g, 78, 120, 24, 116, 8); g.fill()
    g.fillStyle = '#8a5a32'; oval(g, 90, 86, 80, 80); g.fill()
    const wood = g.createRadialGradient(80, 76, 6, 90, 86, 72)
    wood.addColorStop(0, '#f5d4a0'); wood.addColorStop(1, '#dca569')
    g.fillStyle = wood; oval(g, 90, 84, 70, 70); g.fill()
    g.strokeStyle = 'rgba(160,100,50,0.45)'; g.lineWidth = 2
    for (const r of [58, 44, 30]) { oval(g, 90, 84, r, r * 0.96); g.stroke() }
    g.fillStyle = '#1f6f73'; g.strokeStyle = '#1f6f73'; g.lineJoin = 'round'; g.lineCap = 'round'
    g.beginPath(); g.moveTo(48, 72); g.lineTo(64, 72); g.lineTo(86, 52); g.lineTo(86, 116); g.lineTo(64, 96); g.lineTo(48, 96)
    g.closePath(); g.fill()
    g.lineWidth = 7
    for (const r of [16, 32]) { g.beginPath(); g.arc(92, 84, r, -0.8, 0.8); g.stroke() }
    t.refresh()
  }

  /** Valley backdrop, a woven mat stage and swaying festival bunting. */
  private scenery() {
    this.add.image(600, 360, 'valley').setDisplaySize(1280, 720)
    const ground = this.add.graphics()
    ground.fillStyle(0x5e3b25, 0.16).fillEllipse(600, 600, 1180, 210)
    ground.fillStyle(0xd9a066, 1)
    ground.fillPoints([{ x: 130, y: 500 }, { x: 1070, y: 500 }, { x: 1150, y: 640 }, { x: 50, y: 640 }], true)
    for (let k = 0; k < 14; k++) {
      const top = 130 + k * 72, bottom = 50 + k * 85.7
      ground.lineStyle(k % 2 ? 6 : 10, k % 2 ? 0xf6c64a : 0xc0573f, 0.75)
      ground.lineBetween(top + 36, 500, bottom + 43, 640)
    }
    ground.lineStyle(8, 0x9b5a34, 1).strokePoints([{ x: 130, y: 500 }, { x: 1070, y: 500 }, { x: 1150, y: 640 }, { x: 50, y: 640 }], true)
    const rope = new Phaser.Curves.QuadraticBezier(new Phaser.Math.Vector2(-20, 22), new Phaser.Math.Vector2(600, 96), new Phaser.Math.Vector2(1220, 22))
    this.add.graphics().lineStyle(4, 0x7a4326, 1).strokePoints(rope.getPoints(40))
    const flags = [0xf08a6c, 0xf6c64a, 0x5cbfc4, 0xb59be0]
    for (let k = 1; k < 16; k++) {
      const at = rope.getPoint(k / 16)
      const flag = this.add.triangle(at.x, at.y, -20, 0, 20, 0, 0, 36, flags[k % 4]!)
        .setOrigin(0.5, 0).setStrokeStyle(3, 0xfffdf2)
      if (!this.still) this.tweens.add({ targets: flag, angle: k % 2 ? 6 : -6, duration: 1400 + 90 * (k % 5),
        yoyo: true, repeat: -1, ease: 'Sine.inOut' })
    }
  }

  private makePad(spec: typeof specs[number], i: number): Pad {
    const height = spec.h * spec.scale
    const root = this.add.container(spec.x, spec.y).setDepth(5)
    root.add(this.add.ellipse(0, height / 2 - 4, spec.w * spec.scale * 0.95, 34, 0x5e3b25, 0.25))
    const glow = this.add.ellipse(0, 0, spec.w * spec.scale + 70, height + 50, 0xffdf69, 0.5)
      .setStrokeStyle(8, 0xfff6c8).setVisible(false)
    const body = this.add.image(0, height / 2, 'drum-' + i).setOrigin(0.5, 1).setScale(spec.scale)
    root.add([glow, body])
    const pad = { ...spec, rx: spec.w * spec.scale / 2 + 12, ry: height / 2 + 12, root, body, glow }
    this.idle(pad, i)
    return pad
  }

  /** Plank across the top: whose turn it is, and one bead per step of the pattern. */
  private makeBoard() {
    this.board = this.add.container().setDepth(6)
    const plank = this.add.graphics()
    plank.fillStyle(0x5e3b25, 0.22).fillRoundedRect(362, 80, 480, 88, 34)
    plank.fillStyle(0x8a5a32, 1).fillRoundedRect(356, 70, 480, 88, 34)
    plank.fillStyle(0xb07a48, 0.6).fillRoundedRect(366, 76, 460, 36, 24)
    plank.fillStyle(0xfffdf2, 1).fillCircle(badge.x, badge.y, 40)
    plank.lineStyle(5, 0xf6c64a, 1).strokeCircle(badge.x, badge.y, 40)
    this.turnIcon = this.add.image(badge.x, badge.y, 'icon-look').setScale(0.78)
    this.beads = this.add.container()
    this.cursor = this.add.circle(0, 0, 38).setStrokeStyle(6, 0xf6c64a).setVisible(false)
    this.board.add([plank, this.turnIcon, this.beads, this.cursor])
    // The container carries the position. Only the inner triangle bobs.
    const point = this.add.triangle(0, 0, -26, 0, 26, 0, 0, 34, 0xf6c64a).setStrokeStyle(5, 0xfffdf2)
    this.arrow = this.add.container(0, 0, [point]).setDepth(8).setVisible(false)
    this.replay = this.add.container(sign.x, sign.y + 34, [
      this.add.ellipse(0, 112, 90, 18, 0x5e3b25, 0.22),
      this.add.image(0, 0, 'sign').setScale(0.95),
    ]).setDepth(6)
    if (!this.still) {
      this.tweens.add({ targets: this.cursor, scale: 1.12, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.inOut' })
      this.tweens.add({ targets: point, y: 14, duration: 420, yoyo: true, repeat: -1, ease: 'Sine.inOut' })
    }
  }

  // ---------- motion ----------

  /** Gentle breathing so the drums feel alive. Off with reduced motion. */
  private idle(pad: Pad, i: number) {
    const height = pad.h * pad.scale
    this.tweens.killTweensOf(pad.body)
    pad.body.setPosition(0, height / 2).setScale(pad.scale).setAngle(0)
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
    this.tweens.add({ targets: pad.body, scaleY: pad.scale * 0.88, scaleX: pad.scale * 1.06, duration: 110,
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
    this.board.setVisible(echo)
    this.replay.setVisible(echo).setAlpha(this.phase === 'demo' && !this.waiting && !this.done ? 0.55 : 1)
    this.turnIcon.setTexture(echo && this.phase !== 'turn' ? 'icon-look' : 'icon-hand')
    this.beads.removeAll(true)
    const shown = this.done ? this.pattern.length : this.phase === 'demo' ? this.lit : this.phase === 'turn' ? this.step : 0
    this.pattern.forEach((drum, i) => {
      const { x, y } = beadAt(i)
      const filled = i < shown
      this.beads.add(this.add.circle(x, y, 32, 0xfffdf2).setStrokeStyle(5, filled ? this.pads[drum]!.color : 0xd9c9a8))
      if (filled || helping) {
        const icon = this.add.image(x, y + 2, 'drum-' + drum).setAlpha(filled ? 1 : 0.4)
        this.beads.add(icon.setScale(52 / Math.max(icon.width, icon.height)))
      } else this.beads.add(this.add.circle(x, y, 8, 0xd9c9a8))
    })
    this.cursor.setVisible(turn).setPosition(beadAt(this.step).x, beadAt(this.step).y)
    const target = helping ? this.pattern[this.step] : undefined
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
    const status = this.task === 'free'
      ? `Chơi tự do. Đã gõ ${this.taps} tiếng trống`
      : this.done ? `Đúng rồi! Con đã gõ lại đủ ${total} tiếng: ${this.names(this.pattern)}`
        : this.phase === 'demo' ? `Nghe mẫu ${total} tiếng: ${this.names(this.pattern)}`
          : this.abandoned ? 'Lượt nghe đã dừng. Chạm vào loa để bắt đầu lượt mới'
          : this.phase === 'idle' ? 'Mẫu đang dừng. Chạm vào loa hoặc một chiếc trống để nghe lại'
            : `${this.hinted ? `Gợi ý: gõ trống ${this.pads[this.pattern[this.step]!]!.name} đang sáng. ` : ''}`
              + `Lượt của con: gõ ${this.names(this.pattern)}. Đã gõ ${this.step}/${total}`
    this.port.onState?.({
      task: this.task, skill: 'listening', status,
      hinted: this.hinted, interrupted: this.interrupted, done: this.done,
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
    const start = () => {
      // A pause, a new round or an exit cancels a late end of the voice.
      if (token !== this.cueToken || this.gone) return
      this.playDemo(AFTER_VOICE_MS)
    }
    this.demo.push(this.time.delayedCall(VOICE_MS, start))
    this.refresh()
    this.publish()
    this.port.cue?.('music.echo', start)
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
    const result = press(this.pattern, this.step, hit)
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

  /** A new pattern at the same length with clean flags, so the child can still earn the star. */
  private restart() {
    this.pattern = makePattern(this.length)
    this.hinted = this.interrupted = this.abandoned = false
    this.fresh = true
    this.playDemo(300)
  }

  next() {
    if (this.task === 'free') this.length = MIN_LENGTH
    else if (this.done) this.length = nextLength(this.length, { done: this.done, hinted: this.hinted, interrupted: this.interrupted })
    else return
    this.task = 'echo'
    this.stopDemo()
    this.effects.removeAll(true)
    this.pads.forEach((pad, i) => {
      this.tweens.killTweensOf(pad.root)
      pad.root.setY(pad.y)
      this.idle(pad, i)
    })
    this.pattern = makePattern(this.length)
    this.hinted = this.done = this.interrupted = this.abandoned = false
    this.fresh = true
    this.announce()
  }
}

export const createMusic = (port: SessionPort) => new Music(port)

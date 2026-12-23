import Phaser from 'phaser'
import type { Action, Controls, SessionPort } from '../../runtime/contract'
import { asset } from '../../runtime/registry'
import { complete, kinds, names, nextLevel, place, puzzle, SLOTS, type Kind, type Puzzle } from './rules'

type Point = { x: number; y: number }
type Piece = {
  kind: Kind; home: Point; slot: number | null; locked: boolean
  body: Phaser.GameObjects.Container; face: Phaser.GameObjects.Image; shadow: Phaser.GameObjects.Ellipse
}

const W = 1200
const H = 720
const deck = { left: 222, right: 978, y: 330, step: 126 }
const trayY = 555
const duckFrom = { x: 128, y: 292 }
const duckTo = { x: 1072, y: 292 }
const ink = 0x6b3b22
const shade = 0x5e3b25
const colors: Record<Kind, number> = { circle: 0xe8735a, square: 0xf2c14e, triangle: 0x4fb3a9, star: 0x6aa7d8 }
const slotAt = (i: number): Point => ({ x: deck.left + deck.step * (i + 0.5), y: deck.y })

class Bridge extends Phaser.Scene implements Controls {
  private task: 'free' | 'pattern' = 'free'
  private level = 0
  private round = -1
  private board: Puzzle = puzzle(0, 0)
  private pieces: Piece[] = []
  private held: number | null = null
  private from: Point = { x: 0, y: 0 }
  private fromSlot: number | null = null
  private top = 0
  private done = false
  private hinted = false
  private interrupted = false
  private missed: Kind | null = null
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)').matches
  private gaps!: Phaser.GameObjects.Graphics
  private beacon!: Phaser.GameObjects.Graphics
  private ghost!: Phaser.GameObjects.Image
  private duck!: Phaser.GameObjects.Container
  private duckFace!: Phaser.GameObjects.Image
  private effects!: Phaser.GameObjects.Container
  private hoverRing!: Phaser.GameObjects.Graphics
  private helpRing!: Phaser.GameObjects.Graphics

  constructor(private port: SessionPort) { super('bridge') }

  preload() {
    this.load.image('valley', asset('art/common/valley.png'))
  }

  create() {
    if (!this.textures.exists('valley')) {
      this.port.onError?.()
      return
    }
    this.add.image(600, 360, 'valley').setDisplaySize(1280, 720)
    this.world()
    this.gaps = this.add.graphics().setDepth(3)
    this.beacon = this.add.graphics().setDepth(4)
    this.ghost = this.add.image(0, 0, this.plank('circle')).setOrigin(0.5, 42 / 96).setAlpha(0.45).setDepth(5)
    this.duckFace = this.add.image(0, 0, this.duckTexture()).setOrigin(0.5, 0.92).setScale(0.95)
    this.duck = this.add.container(duckFrom.x, duckFrom.y, [
      this.add.ellipse(0, 2, 70, 14, shade, 0.22), this.duckFace,
    ]).setDepth(50)
    this.effects = this.add.container().setDepth(300)
    this.hoverRing = this.ring(0xfff3b0)
    this.helpRing = this.ring(0xffc036)
    if (!this.still) {
      this.tweens.add({ targets: this.duckFace, scaleY: 0.9, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' })
    }
    this.layout()
    this.port.onReady?.(this)
    this.port.cue?.('bridge.free')
    this.publish()
  }

  /** Stream, earth banks, bamboo, haystack, lotus and the bridge frame: painted once. */
  private world() {
    const g = this.add.graphics().setDepth(1)
    // Stream between the banks, with a lighter band where the light falls.
    g.fillStyle(0x3f8fb4).fillPoints([
      { x: 150, y: 372 }, { x: 1050, y: 372 }, { x: 1060, y: 470 }, { x: 900, y: 506 },
      { x: 600, y: 494 }, { x: 300, y: 508 }, { x: 140, y: 470 },
    ], true)
    g.fillStyle(0x7cc4dc, 0.8).fillRect(160, 376, 880, 20)
    g.fillStyle(0x8cc152).fillEllipse(600, 510, 1180, 34)
    for (const side of [-1, 1]) {
      const x = (v: number) => 600 + side * (v - 600)
      g.fillStyle(shade, 0.2).fillEllipse(x(120), 518, 300, 30)
      g.fillStyle(0x9c6a3f).fillPoints([
        { x: x(-30), y: 290 }, { x: x(240), y: 290 }, { x: x(228), y: 340 },
        { x: x(212), y: 430 }, { x: x(196), y: 512 }, { x: x(-30), y: 512 },
      ], true)
      g.lineStyle(4, 0x7a4a2a, 0.5)
      g.lineBetween(x(20), 360, x(200), 352).lineBetween(x(10), 430, x(190), 440)
      g.fillStyle(0xc78f5a, 0.6).fillCircle(x(70), 396, 9).fillCircle(x(150), 470, 7)
      g.fillStyle(0x7fb446).fillRoundedRect(Math.min(x(-30), x(246)), 278, 276, 26, 13)
      g.fillStyle(0x5f9a35)
      for (const t of [30, 96, 170, 226]) g.fillTriangle(x(t - 8), 284, x(t), 262, x(t + 8), 284)
    }
    this.bamboo(g)
    this.haystack(g)
    // Lotus pads and a bud on the water.
    for (const [lx, ly, w] of [[320, 446, 70], [770, 456, 60], [930, 430, 46]] as const) {
      g.fillStyle(0x4f8f3c).fillEllipse(lx, ly, w, w * 0.34)
      g.fillStyle(0x6fb04d).fillEllipse(lx - 3, ly - 3, w - 10, w * 0.26)
      g.lineStyle(2, 0x3f7a30).lineBetween(lx, ly - 2, lx + w * 0.4, ly - 6)
    }
    g.fillStyle(0xf29bb0).fillEllipse(776, 444, 22, 30)
    g.fillStyle(0xffc6d2).fillEllipse(772, 440, 9, 18)
    // Posts in the water, the long beam and rope rails behind the planks.
    const f = this.add.graphics().setDepth(2)
    for (const px of [deck.left, 600, deck.right]) {
      f.fillStyle(0x7a4a2a).fillRoundedRect(px - 10, 344, 20, 128, 6)
      f.fillStyle(0xfff6df, 0.55).fillEllipse(px, 470, 52, 10)
    }
    f.fillStyle(ink).fillRoundedRect(deck.left - 14, 362, deck.right - deck.left + 28, 22, 9)
    f.fillStyle(0x8a5330).fillRoundedRect(deck.left - 14, 362, deck.right - deck.left + 28, 12, 6)
    for (let k = 0; k <= SLOTS; k += 1) {
      const px = deck.left + deck.step * k
      const end = k === 0 || k === SLOTS
      f.fillStyle(0x8a5330).fillRoundedRect(px - (end ? 9 : 6), 236, end ? 18 : 12, 62, 5)
      f.fillStyle(0xd59a63).fillCircle(px, 236, end ? 11 : 8)
      f.lineStyle(3, ink, 0.8).strokeCircle(px, 236, end ? 11 : 8)
      if (k < SLOTS) {
        const rope = new Phaser.Curves.QuadraticBezier(
          new Phaser.Math.Vector2(px, 242), new Phaser.Math.Vector2(px + deck.step / 2, 266),
          new Phaser.Math.Vector2(px + deck.step, 242))
        f.lineStyle(6, 0xd9b77a)
        rope.draw(f, 16)
      }
    }
    // Ripples drift gently when motion is allowed.
    const ripples = this.add.graphics().setDepth(1.5)
    ripples.lineStyle(4, 0xe9f7fb, 0.7)
    for (const [rx, ry] of [[260, 410], [470, 440], [660, 420], [860, 470], [400, 482]] as const) {
      ripples.beginPath(); ripples.arc(rx, ry, 18, Math.PI * 1.15, Math.PI * 1.85); ripples.strokePath()
      ripples.lineBetween(rx + 26, ry - 8, rx + 48, ry - 8)
    }
    if (!this.still) {
      this.tweens.add({ targets: ripples, x: 14, duration: 2200, yoyo: true, repeat: -1, ease: 'Sine.inOut' })
    }
  }

  private bamboo(g: Phaser.GameObjects.Graphics) {
    for (const [bx, top] of [[34, 40], [66, 90], [96, 60]] as const) {
      g.fillStyle(0x6aa842).fillRoundedRect(bx - 8, top, 16, 284 - top, 6)
      g.fillStyle(0x9ccf5f).fillRect(bx - 4, top + 4, 4, 276 - top)
      g.lineStyle(4, 0x4c7f2c)
      for (let y = top + 44; y < 280; y += 52) g.lineBetween(bx - 9, y, bx + 9, y)
      g.fillStyle(0x5f9a35)
      g.fillTriangle(bx, top + 30, bx + 46, top + 10, bx + 40, top + 24)
      g.fillTriangle(bx, top + 70, bx - 40, top + 52, bx - 36, top + 64)
    }
  }

  /** Haystack and a conical hat wait on the far bank: where the duckling is going. */
  private haystack(g: Phaser.GameObjects.Graphics) {
    g.fillStyle(shade, 0.22).fillEllipse(1112, 286, 150, 22)
    g.fillStyle(0xd9a93f).fillEllipse(1112, 248, 136, 92)
    g.fillStyle(0xeec56a).fillEllipse(1106, 240, 114, 70)
    g.lineStyle(3, 0xb9862c, 0.8)
    for (const dx of [-40, -16, 8, 32]) g.lineBetween(1112 + dx, 212, 1112 + dx * 1.3, 284)
    g.lineStyle(6, 0x8a5330).lineBetween(1112, 210, 1112, 186)
    g.fillStyle(0xf3e2b3).fillTriangle(1124, 300, 1160, 268, 1196, 300)
    g.lineStyle(3, 0xc9a062).strokeTriangle(1124, 300, 1160, 268, 1196, 300)
    g.lineBetween(1136, 290, 1184, 290)
  }

  private ring(color: number) {
    const ring = this.add.graphics().setDepth(250).setVisible(false)
    ring.lineStyle(7, color, 0.95).strokeRoundedRect(-68, -50, 136, 100, 20)
    return ring
  }

  /** A wooden plank: thick side, warm top, grain, nails and a cream badge with shape and colour. */
  private plank(kind: Kind) {
    const key = `bridge-${kind}`
    if (this.textures.exists(key)) return key
    const g = this.make.graphics({}, false)
    g.fillStyle(0x8a5330).fillRoundedRect(4, 12, 112, 78, 14)
    g.lineStyle(4, ink).strokeRoundedRect(4, 12, 112, 78, 14)
    g.fillStyle(0xd9a066).fillRoundedRect(4, 4, 112, 76, 14)
    g.lineStyle(4, ink).strokeRoundedRect(4, 4, 112, 76, 14)
    g.lineStyle(3, 0xa8693c, 0.5)
    g.lineBetween(14, 24, 34, 22).lineBetween(88, 64, 108, 62).lineBetween(12, 66, 28, 68).lineBetween(90, 20, 106, 24)
    g.lineStyle(4, 0xf3c993, 0.9).lineBetween(20, 12, 100, 12)
    g.fillStyle(ink).fillCircle(16, 42, 4).fillCircle(104, 42, 4)
    g.fillStyle(0xfff6df).fillCircle(60, 42, 31)
    g.lineStyle(3, ink, 0.5).strokeCircle(60, 42, 31)
    g.fillStyle(colors[kind]).lineStyle(4, ink)
    const [cx, cy] = [60, 44]
    if (kind === 'circle') g.fillCircle(cx, cy, 20).strokeCircle(cx, cy, 20)
    else if (kind === 'square') g.fillRoundedRect(cx - 18, cy - 18, 36, 36, 5).strokeRoundedRect(cx - 18, cy - 18, 36, 36, 5)
    else if (kind === 'triangle') g.fillTriangle(cx, cy - 23, cx + 22, cy + 16, cx - 22, cy + 16).strokeTriangle(cx, cy - 23, cx + 22, cy + 16, cx - 22, cy + 16)
    else {
      const star = Array.from({ length: 10 }, (_, i) => {
        const r = i % 2 ? 10 : 23
        const a = -Math.PI / 2 + i * Math.PI / 5
        return { x: cx + Math.cos(a) * r, y: cy - 1 + Math.sin(a) * r }
      })
      g.fillPoints(star, true).strokePoints(star, true)
    }
    g.fillStyle(0xffffff, 0.45).fillEllipse(cx - 7, cy - 10, 12, 6)
    g.generateTexture(key, 120, 96)
    g.destroy()
    return key
  }

  /** An original yellow duckling, drawn once. */
  private duckTexture() {
    const key = 'bridge-duck'
    if (this.textures.exists(key)) return key
    const g = this.make.graphics({}, false)
    g.fillStyle(0xf28c28).fillEllipse(44, 92, 22, 9).fillEllipse(64, 92, 22, 9)
    g.lineStyle(4, ink)
    g.fillStyle(0xffd84d).fillTriangle(10, 50, 28, 46, 24, 66).strokeTriangle(10, 50, 28, 46, 24, 66)
    g.fillEllipse(54, 66, 78, 48).strokeEllipse(54, 66, 78, 48)
    g.fillCircle(76, 34, 24).strokeCircle(76, 34, 24)
    g.fillStyle(0xf28c28).fillEllipse(102, 38, 24, 12).strokeEllipse(102, 38, 24, 12)
    g.fillStyle(0x2f1a0f).fillCircle(82, 28, 4.5)
    g.fillStyle(0xffffff).fillCircle(83.5, 26.5, 1.6)
    g.fillStyle(0xf6a08a, 0.7).fillCircle(70, 42, 6)
    g.lineStyle(4, 0xe0a82e).beginPath().arc(48, 64, 18, 0.2, 2.6).strokePath()
    g.fillStyle(0xfff3b0, 0.7).fillEllipse(64, 20, 14, 7)
    g.generateTexture(key, 120, 100)
    g.destroy()
    return key
  }

  private piece(kind: Kind, at: Point, slot: number | null, locked: boolean, i: number): Piece {
    const shadow = this.add.ellipse(0, 48, 104, 18, shade, 0.24)
    const face = this.add.image(0, 0, this.plank(kind)).setOrigin(0.5, 42 / 96)
    const body = this.add.container(at.x, at.y, [shadow, face]).setDepth(10 + i * 0.01)
    if (!this.still) {
      body.setScale(0.6).setAlpha(0)
      this.tweens.add({ targets: body, scale: 1, alpha: 1, duration: 380, delay: 60 * i, ease: 'Back.out' })
    }
    return { kind, home: at, slot, locked, body, face, shadow }
  }

  private layout() {
    for (const p of this.pieces) {
      this.tweens.killTweensOf([p.body, p.face])
      p.body.destroy()
    }
    this.effects.removeAll(true)
    this.tweens.killTweensOf([this.beacon, this.helpRing, this.duck, this.gaps])
    this.gaps.setX(0)
    this.duck.setPosition(duckFrom.x, duckFrom.y).setScale(1, 1)
    this.held = null
    this.top = 0
    if (this.task === 'free') {
      this.pieces = Array.from({ length: 8 }, (_, j) =>
        this.piece(kinds[j % kinds.length]!, { x: 110 + 140 * j, y: trayY }, null, false, j))
    } else {
      const { row, blanks, tray } = this.board
      const prefix = row.flatMap((kind, i) => blanks.includes(i) ? [] : [this.piece(kind, slotAt(i), i, true, i)])
      const loose = tray.map((kind, j) =>
        this.piece(kind, { x: 600 + (j - (tray.length - 1) / 2) * 170, y: trayY }, null, false, prefix.length + j))
      this.pieces = [...prefix, ...loose]
      this.echo(prefix)
    }
    this.drawGaps()
    this.refreshHelp()
  }

  /** The example planks nod one after another, so the rhythm is seen before the child continues it. */
  private echo(prefix: Piece[]) {
    if (this.still) return
    prefix.forEach((p, i) => this.tweens.add({
      targets: p.face, y: -14, duration: 170, yoyo: true, delay: 700 + i * 380, ease: 'Sine.out',
    }))
  }

  private filled(): (Kind | null)[] {
    const row: (Kind | null)[] = Array(SLOTS).fill(null)
    for (const p of this.pieces) if (p.slot !== null) row[p.slot] = p.kind
    return row
  }

  /** Empty slots show the water below. In the challenge, open blanks glow. */
  private drawGaps() {
    const filled = this.filled()
    const g = this.gaps.clear()
    const b = this.beacon.clear()
    this.tweens.killTweensOf(b)
    b.setAlpha(1)
    let open = false
    for (let i = 0; i < SLOTS; i += 1) {
      if (filled[i]) continue
      const { x, y } = slotAt(i)
      g.fillStyle(0x24546b, 0.9).fillRoundedRect(x - 54, y - 36, 108, 74, 14)
      g.lineStyle(4, 0x9fd6e8, 0.6).lineBetween(x - 30, y + 14, x + 6, y + 14)
      g.lineStyle(4, ink, 0.8).strokeRoundedRect(x - 54, y - 36, 108, 74, 14)
      if (this.task === 'pattern' && !this.done && this.board.blanks.includes(i)) {
        b.lineStyle(7, 0xfff3b0, 0.95).strokeRoundedRect(x - 62, y - 44, 124, 90, 18)
        open = true
      }
    }
    if (open && !this.still) {
      this.tweens.add({ targets: b, alpha: 0.25, duration: 850, yoyo: true, repeat: -1, ease: 'Sine.inOut' })
    }
  }

  /** After a mistake: a faint plank shows what goes in the next blank, and its twin glows on the mat. */
  private refreshHelp() {
    this.tweens.killTweensOf(this.helpRing)
    const filled = this.filled()
    const blank = this.board.blanks.find(i => !filled[i])
    const show = this.task === 'pattern' && this.hinted && !this.done && blank !== undefined
    this.ghost.setVisible(show)
    this.helpRing.setVisible(false).setAlpha(1)
    if (!show) return
    const kind = this.board.row[blank]!
    this.ghost.setTexture(this.plank(kind)).setPosition(slotAt(blank).x, deck.y)
    const twin = this.pieces.find((p, i) => p.kind === kind && p.slot === null && i !== this.held)
    if (!twin) return
    this.helpRing.setPosition(twin.home.x, twin.home.y).setVisible(true)
    if (!this.still) this.tweens.add({ targets: this.helpRing, alpha: 0.3, duration: 700, yoyo: true, repeat: -1 })
  }

  private index(target: string) {
    return Number(/^plank-(\d+)$/.exec(target)?.[1])
  }

  private lift(p: Piece, up: boolean) {
    p.face.setY(up ? -12 : 0).setScale(up ? 1.08 : 1)
    p.shadow.setScale(up ? 0.8 : 1).setAlpha(up ? 0.6 : 1)
  }

  private publish() {
    const piece = this.held === null ? null : this.pieces[this.held]!
    const holding = piece ? `Đang cầm miếng gỗ hình ${names[piece.kind]}` : ''
    const filled = this.filled()
    let parts: string[]
    if (this.task === 'free') {
      const count = filled.filter(Boolean).length
      parts = [count ? `Chơi tự do. Cầu có ${count} miếng gỗ` : 'Chơi tự do. Cầu còn trống']
    } else if (this.done) {
      parts = ['Cây cầu đã lát xong. Vịt con qua cầu rồi']
    } else {
      const open = this.board.blanks.filter(i => !filled[i]).length
      parts = [
        this.missed ? `Miếng hình ${names[this.missed]} chưa hợp. Hình mờ chỉ miếng cần tìm` : '',
        'Cầu: ' + filled.map(k => k ? names[k] : 'ô trống').join(', '),
        `Còn ${open} ô trống`,
      ]
    }
    this.port.onState?.({
      task: this.task, skill: 'patterns', status: [...parts, holding].filter(Boolean).join('. '),
      hinted: this.hinted, interrupted: this.interrupted, done: this.done,
    })
  }

  hitTest(x: number, y: number) {
    if (this.done || x < 0 || y < 0 || x > W || y > H) return null
    if (this.held !== null) {
      const i = Math.floor((x - deck.left) / deck.step)
      return i >= 0 && i < SLOTS && Math.abs(y - deck.y) <= 80 ? 'slot-' + i : 'floor'
    }
    let target: string | null = null
    let depth = -Infinity
    for (const [i, p] of this.pieces.entries()) {
      if (p.locked || Math.abs(x - p.body.x) > 70 || Math.abs(y - p.body.y) > 56 || p.body.depth <= depth) continue
      depth = p.body.depth
      target = 'plank-' + i
    }
    return target
  }

  isGrabbable(target: string) {
    const p = this.pieces[this.index(target)]
    return !this.done && this.held === null && p !== undefined && !p.locked
  }

  isHolding() { return this.held !== null }

  hover(target: string | null) {
    const p = target && this.held === null && !this.done ? this.pieces[this.index(target)] : undefined
    this.hoverRing.setVisible(!!p && !p.locked)
    if (p) this.hoverRing.setPosition(p.body.x, p.body.y)
  }

  preview(x: number, y: number) {
    if (this.held !== null) this.pieces[this.held]!.body.setPosition(x, y)
  }

  dispatch(action: Action) {
    if (this.done) return
    if (action.kind === 'pause') this.interrupted = true
    if (action.kind === 'cancel' || action.kind === 'pause') {
      this.putBack()
    } else if (action.kind === 'grab' && this.held === null) {
      const i = this.index(action.target)
      const p = this.pieces[i]
      if (!p || p.locked) return
      this.tweens.killTweensOf([p.body, p.face])
      this.held = i
      this.from = { x: p.body.x, y: p.body.y }
      this.fromSlot = p.slot
      p.slot = null
      this.hoverRing.setVisible(false)
      p.body.setDepth(200).setScale(1).setAlpha(1)
      this.lift(p, true)
      this.drawGaps()
      this.refreshHelp()
    } else if (action.kind === 'drop' && this.held !== null) {
      const p = this.pieces[this.held]!
      const slot = /^slot-(\d)$/.exec(action.target)
      this.held = null
      this.lift(p, false)
      const s = slot ? Number(slot[1]) : null
      if (this.task === 'free') this.freeDrop(p, s)
      else this.patternDrop(p, s)
      this.drawGaps()
      this.refreshHelp()
    }
    this.publish()
  }

  /** Cancel or pause: the held plank returns to where it was picked up. Nothing is judged. */
  private putBack() {
    if (this.held === null) return
    const p = this.pieces[this.held]!
    this.held = null
    this.lift(p, false)
    p.slot = this.fromSlot
    this.settle(p, this.from)
    this.drawGaps()
    this.refreshHelp()
  }

  private settle(p: Piece, to: Point, clack = false) {
    p.body.setDepth(10 + ++this.top * 0.01)
    this.tweens.killTweensOf(p.body)
    if (this.still) {
      p.body.setPosition(to.x, to.y)
      return
    }
    this.tweens.add({ targets: p.body, x: to.x, y: to.y, duration: 240, ease: 'Back.out',
      onComplete: () => {
        if (clack) this.tweens.add({ targets: p.body, scaleX: 1.06, scaleY: 0.9, duration: 90, yoyo: true })
      } })
  }

  /** Free play: any plank in any slot; a full slot swaps; dropping elsewhere puts it back on the mat. */
  private freeDrop(p: Piece, slot: number | null) {
    if (slot === null) {
      this.settle(p, p.home)
      return
    }
    const other = this.pieces.find(q => q !== p && q.slot === slot)
    if (other) {
      other.slot = this.fromSlot
      this.settle(other, this.fromSlot === null ? other.home : slotAt(this.fromSlot))
    }
    p.slot = slot
    this.settle(p, slotAt(slot), true)
  }

  /** Rules decide before any snap. A wrong plank is never turned into the right one. */
  private patternDrop(p: Piece, slot: number | null) {
    const verdict = slot === null ? 'closed' : place(this.board, this.filled(), slot, p.kind)
    if (verdict === 'closed') {
      this.settle(p, p.home)
    } else if (verdict === 'fit') {
      p.slot = slot
      p.locked = true
      this.missed = null
      this.settle(p, slotAt(slot!), true)
      if (complete(this.board, this.filled())) {
        this.done = true
        this.port.cue?.('bridge.success')
        this.celebrate()
      }
    } else {
      this.missed = p.kind
      this.hinted = true
      this.port.cue?.('bridge.retry')
      p.body.setDepth(10 + ++this.top * 0.01)
      if (this.still) p.body.setPosition(p.home.x, p.home.y)
      else {
        this.tweens.add({ targets: p.body, x: p.home.x, y: p.home.y, duration: 560, ease: 'Back.out' })
        this.tweens.killTweensOf(this.gaps)
        this.tweens.add({ targets: this.gaps.setX(0), x: 6, duration: 70, yoyo: true, repeat: 3 })
      }
    }
  }

  /** The duckling waddles over the finished bridge to the haystack. */
  private celebrate() {
    this.hoverRing.setVisible(false)
    if (this.still) {
      this.duck.setPosition(duckTo.x, duckTo.y)
      this.sparkle()
      return
    }
    for (const p of this.pieces) {
      this.tweens.add({ targets: p.face, y: -8, duration: 140, yoyo: true, delay: 200 + (p.slot ?? 0) * 90 })
    }
    this.tweens.add({ targets: this.duck, x: duckTo.x, duration: 2600, delay: 600, ease: 'Sine.inOut',
      onComplete: () => this.sparkle() })
    this.tweens.add({ targets: this.duck, y: duckTo.y - 12, duration: 160, delay: 600, yoyo: true, repeat: 7 })
  }

  private sparkle() {
    for (let i = 0; i < 7; i++) {
      const a = Math.PI * (1.05 + i * 0.15)
      const at = { x: duckTo.x - 10 + Math.cos(a) * 70, y: duckTo.y - 50 + Math.sin(a) * 50 }
      const star = this.add.star(at.x, at.y, 5, 9, 20, i % 2 ? 0xffc036 : 0xfff3b0).setStrokeStyle(3, 0xfff7d6)
      this.effects.add(star)
      if (!this.still) {
        this.tweens.add({ targets: star, x: at.x + Math.cos(a) * 60, y: at.y + Math.sin(a) * 60,
          angle: 70, alpha: 0, duration: 1100, ease: 'Quad.out', delay: i * 40 })
      } else this.time.delayedCall(1600, () => star.destroy())
    }
  }

  next() {
    if (this.task === 'pattern' && !this.done) return
    this.level = this.task === 'free' ? 0 : nextLevel(this.level, { hinted: this.hinted, interrupted: this.interrupted })
    this.task = 'pattern'
    this.round++
    this.board = puzzle(this.level, this.round)
    this.done = this.hinted = this.interrupted = false
    this.missed = null
    this.layout()
    this.port.cue?.('bridge.pattern')
    this.publish()
  }
}

export const createBridge = (port: SessionPort) => new Bridge(port)

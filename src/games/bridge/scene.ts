import Phaser from 'phaser'
import type { Action, Controls, SessionPort } from '../../runtime/contract'
import { preloadArt, prepareArt } from '../art'
import { clamp, complete, cueFor, kinds, names, place, puzzle, SLOTS, type Kind, type Puzzle } from './rules'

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
const shade = 0x5e3b25
const wood = {
  side: 0xa4683c, deep: 0x7d4a2a, top: 0xdca36a, warm: 0xc98c55, light: 0xf3c993,
  grain: 0x9a5f36, peg: 0x8a5330, paper: 0xfff4dc,
}
const colors: Record<Kind, number> = { circle: 0xe8735a, square: 0xf2c14e, triangle: 0x4fb3a9, star: 0x6aa7d8 }
const slotAt = (i: number): Point => ({ x: deck.left + deck.step * (i + 0.5), y: deck.y })

class Bridge extends Phaser.Scene implements Controls {
  private task: 'free' | 'pattern' = 'free'
  private level = 1
  private round = -1
  private board: Puzzle = puzzle(1, 0)
  private pieces: Piece[] = []
  private held: number | null = null
  private from: Point = { x: 0, y: 0 }
  private fromSlot: number | null = null
  private top = 0
  private done = false
  private hinted = false
  private interrupted = false
  private missed: Kind | null = null
  /** The blank where the last wrong plank was tried, so help shows there. */
  private helpAt: number | null = null
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)').matches
  private gaps!: Phaser.GameObjects.Graphics
  private beacon!: Phaser.GameObjects.Graphics
  private guide!: Phaser.GameObjects.Graphics
  private ghost!: Phaser.GameObjects.Image
  private duck!: Phaser.GameObjects.Container
  private duckFace!: Phaser.GameObjects.Image
  private effects!: Phaser.GameObjects.Container
  private hoverRing!: Phaser.GameObjects.Graphics
  private helpRing!: Phaser.GameObjects.Graphics

  constructor(private port: SessionPort) { super('bridge') }

  preload() {
    preloadArt(this, { backdrop: 'art/bridge/stream.webp' })
  }

  create() {
    if (!prepareArt(this)) {
      this.port.onError?.()
      return
    }
    // The painted stream, banks and bridge frame; its deck spans x 202..998, y 298..373.
    this.add.image(0, -52, 'valley').setOrigin(0).setDisplaySize(1200, 784)
    this.add.image(600, 598, 'toys', 'mat').setDisplaySize(1160, 270).setDepth(0.5)
    this.guide = this.add.graphics().setDepth(2)
    this.gaps = this.add.graphics().setDepth(3)
    this.beacon = this.add.graphics().setDepth(4)
    this.ghost = this.add.image(0, 0, this.plank('circle')).setOrigin(0.5, 42 / 96).setAlpha(0.45).setDepth(5)
    this.duckFace = this.add.image(0, 0, 'playthings', 'duck').setOrigin(0.5, 0.965)
    const duckScale = 112 / this.duckFace.width
    this.duckFace.setScale(duckScale)
    this.duck = this.add.container(duckFrom.x, duckFrom.y, [
      this.add.ellipse(0, 2, 92, 16, shade, 0.22), this.duckFace,
    ]).setDepth(50)
    this.effects = this.add.container().setDepth(300)
    this.hoverRing = this.ring(0xfff8bd, 0xffffff)
    this.helpRing = this.ring(0xffd76a, 0xffc036)
    if (!this.still) {
      this.tweens.add({ targets: this.duckFace, scaleY: duckScale * 0.95, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' })
    }
    this.layout()
    this.port.onReady?.(this)
    this.port.cue?.('bridge.free')
    this.publish()
  }

  /** A soft paper halo behind the plank, like the picnic glow. */
  private ring(fill: number, edge: number) {
    const ring = this.add.graphics().setDepth(9).setVisible(false)
    ring.fillStyle(fill, 0.55).fillRoundedRect(-80, -56, 160, 124, 28)
    ring.lineStyle(6, edge, 0.95).strokeRoundedRect(-80, -56, 160, 124, 28)
    return ring
  }

  /** A painted wooden tile: warm washes, soft grain, wooden pegs and a paper badge with shape and colour. */
  private plank(kind: Kind) {
    const key = `bridge-${kind}`
    if (this.textures.exists(key)) return key
    const rng = new Phaser.Math.RandomDataGenerator([kind])
    const g = this.make.graphics({}, false)
    // The thick side peeks below the top board, darker where it meets the ground.
    g.fillStyle(wood.side).fillRoundedRect(5, 14, 110, 78, 16)
    g.fillStyle(wood.deep, 0.3).fillRoundedRect(5, 72, 110, 20, 10)
    g.lineStyle(2, wood.deep, 0.35).strokeRoundedRect(5, 14, 110, 78, 16)
    // The top board: a base wash with lighter and deeper blots.
    g.fillStyle(wood.top).fillRoundedRect(4, 4, 112, 76, 16)
    for (let k = 0; k < 6; k += 1) {
      g.fillStyle(k % 2 ? wood.light : wood.warm, 0.24)
        .fillEllipse(rng.between(38, 82), rng.between(26, 58), rng.between(28, 44), rng.between(14, 24))
    }
    this.grain(g, rng, [18, 32, 54, 68], 12, 108)
    g.lineStyle(2, wood.grain, 0.4).strokeEllipse(24, 62, 12, 7).strokeEllipse(96, 22, 10, 6)
    // Paper highlight along the top edge, and a soft brown rim instead of an ink line.
    g.fillStyle(wood.paper, 0.5).fillRoundedRect(14, 8, 92, 7, 3.5)
    g.lineStyle(3, wood.grain, 0.45).strokeRoundedRect(4, 4, 112, 76, 16)
    for (const px of [16, 104]) {
      g.fillStyle(wood.peg, 0.85).fillCircle(px, 42, 4.5)
      g.fillStyle(wood.light, 0.9).fillCircle(px - 1.2, 40.6, 1.8)
    }
    // A cream paper badge resting on the wood.
    g.fillStyle(wood.deep, 0.22).fillCircle(60, 45, 32)
    g.fillStyle(wood.paper).fillCircle(60, 42, 31)
    g.lineStyle(4, 0xf0dcb4, 0.7).strokeCircle(60, 42, 28)
    g.fillStyle(0xffffff, 0.5).fillEllipse(50, 20, 18, 5)
    const fill = colors[kind]
    g.fillStyle(fill).lineStyle(3, Phaser.Display.Color.IntegerToColor(fill).darken(22).color, 0.9)
    const [cx, cy] = [60, 44]
    if (kind === 'circle') g.fillCircle(cx, cy, 20).strokeCircle(cx, cy, 20)
    else if (kind === 'square') g.fillRoundedRect(cx - 18, cy - 18, 36, 36, 6).strokeRoundedRect(cx - 18, cy - 18, 36, 36, 6)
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

  /** Gently wavy wood grain lines. */
  private grain(g: Phaser.GameObjects.Graphics, rng: Phaser.Math.RandomDataGenerator, rows: number[], from: number, to: number) {
    const v = (x: number, y: number) => new Phaser.Math.Vector2(x, y)
    g.lineStyle(2, wood.grain, 0.3)
    for (const y of rows) {
      const third = (to - from) / 3
      new Phaser.Curves.CubicBezier(v(from, y), v(from + third, y + rng.between(-4, 4)),
        v(to - third, y + rng.between(-4, 4)), v(to, y)).draw(g, 24)
    }
  }

  /** An empty slot: a recessed wooden socket with a glimpse of water below. */
  private slot(g: Phaser.GameObjects.Graphics, x: number, y: number, i: number) {
    const rng = new Phaser.Math.RandomDataGenerator([`slot-${i}`])
    g.fillStyle(shade, 0.18).fillRoundedRect(x - 58, y - 39, 116, 82, 18)
    g.fillStyle(wood.side, 0.95).fillRoundedRect(x - 54, y - 36, 108, 74, 14)
    this.grain(g, rng, [y - 28, y + 30], x - 46, x + 46)
    g.fillStyle(0x6fa9b8, 0.85).fillRoundedRect(x - 44, y - 24, 88, 54, 10)
    for (let k = 0; k < 3; k += 1) {
      g.fillStyle(k % 2 ? 0x5a93a6 : 0xa9d6df, 0.3)
        .fillEllipse(x + rng.between(-18, 18), y + rng.between(-4, 12), rng.between(30, 46), rng.between(12, 20))
    }
    g.lineStyle(3, 0xeaf6f4, 0.7).lineBetween(x - 26, y + 14, x + 4, y + 14).lineBetween(x + 10, y + 2, x + 24, y + 2)
    g.fillStyle(wood.deep, 0.35).fillRoundedRect(x - 44, y - 24, 88, 12, 6)
    g.lineStyle(3, wood.light, 0.6).lineBetween(x - 40, y + 34, x + 40, y + 34)
    g.lineStyle(3, wood.grain, 0.45).strokeRoundedRect(x - 54, y - 36, 108, 74, 14)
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
    this.drawGuide()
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

  /**
   * Mirror levels: a paper fold mark at the centre of the bridge, and soft arcs under the deck
   * joining each plank to its mirror partner, so the model to follow is plain to see.
   */
  private drawGuide() {
    const g = this.guide.clear()
    if (this.task !== 'pattern' || this.board.mode !== 'mirror') return
    const v = (x: number, y: number) => new Phaser.Math.Vector2(x, y)
    for (let i = 0; i < SLOTS / 2; i += 1) {
      const [a, b] = [slotAt(i).x, slotAt(SLOTS - 1 - i).x]
      const dip = 392 + (SLOTS / 2 - i) * 22
      const arc = new Phaser.Curves.QuadraticBezier(v(a, 376), v(600, dip * 2 - 376), v(b, 376))
      g.lineStyle(9, shade, 0.16)
      arc.draw(g, 32)
      g.lineStyle(5, wood.paper, 0.9)
      arc.draw(g, 32)
      for (const x of [a, b]) g.fillStyle(wood.paper, 0.95).fillCircle(x, 376, 6)
    }
    // The fold: a cream ribbon from the rail down to the deck, with a small diamond on top.
    g.fillStyle(shade, 0.16).fillRoundedRect(596, 254, 10, 48, 5)
    g.fillStyle(wood.paper, 0.95).fillRoundedRect(597, 250, 6, 50, 3)
    g.fillStyle(0xffd76a).fillPoints([{ x: 600, y: 236 }, { x: 611, y: 248 }, { x: 600, y: 260 }, { x: 589, y: 248 }], true)
    g.lineStyle(2, wood.grain, 0.5).strokePoints([{ x: 600, y: 236 }, { x: 611, y: 248 }, { x: 600, y: 260 }, { x: 589, y: 248 }], true)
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
      this.slot(g, x, y, i)
      if (this.task === 'pattern' && !this.done && this.board.blanks.includes(i)) {
        b.lineStyle(14, 0xfff3b0, 0.35).strokeRoundedRect(x - 63, y - 45, 126, 92, 20)
        b.lineStyle(5, 0xfffef4, 0.95).strokeRoundedRect(x - 62, y - 44, 124, 90, 18)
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
    const open = this.board.blanks.filter(i => !filled[i])
    const blank = this.helpAt !== null && open.includes(this.helpAt) ? this.helpAt : open[0]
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
        this.board.mode === 'mirror' ? 'Hai nửa cầu giống nhau như soi gương' : '',
        'Cầu: ' + filled.map(k => k ? names[k] : 'ô trống').join(', '),
        `Còn ${open} ô trống`,
      ]
    }
    const challenge = this.task === 'pattern'
    this.port.onState?.({
      task: this.task, skill: 'patterns', status: [...parts, holding].filter(Boolean).join('. '),
      hinted: this.hinted, interrupted: this.interrupted, done: this.done,
      ...challenge && { level: this.level, prompt: this.done ? 'bridge.success' : cueFor(this.level) },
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
      this.helpAt = slot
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

  /** The duckling waddles over the finished bridge to the far bank. */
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

  /** A fresh challenge at the level the child picked (1..6). Only from free play or a finished bridge. */
  next(level = 1) {
    if (this.task === 'pattern' && !this.done) return
    this.level = clamp(level)
    this.task = 'pattern'
    // Each new bridge turns the pieces and, in repair, the holes; the very first stays the known one.
    this.round++
    this.board = puzzle(this.level, this.round)
    this.done = this.hinted = this.interrupted = false
    this.missed = null
    this.helpAt = null
    this.layout()
    this.port.cue?.(cueFor(this.level))
    this.publish()
  }
}

export const createBridge = (port: SessionPort) => new Bridge(port)

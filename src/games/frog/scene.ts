import Phaser from 'phaser'
import type { Action, Controls, SessionPort } from '../../runtime/contract'
import { asset } from '../../runtime/registry'
import { pondArt } from './index'
import { clampLevel, COLS, FREE, hint, inPond, isDir, LEVELS, MAX, onPad, ROWS, run, same, SINK, step, type Cell, type Dir, type Level } from './rules'

const W = 1200
const H = 720
const SIZE = 140
const cream = 0xfffadd
const ink = 0x14555a
const gold = 0xffd76a
const red = 0xd9573f
const shade = 0x1d3f3a

type Point = { x: number; y: number }
type Id = Dir | 'run' | 'undo' | 'clear'

const buttons: Record<Id, Point & { label?: string }> = {
  up: { x: 960, y: 260 }, left: { x: 805, y: 420 }, down: { x: 960, y: 420 }, right: { x: 1115, y: 420 },
  run: { x: 805, y: 625, label: 'Đi' }, undo: { x: 960, y: 625, label: 'Bớt 1' }, clear: { x: 1115, y: 625, label: 'Xóa hết' },
}
const angles: Record<Dir, number> = { up: 0, right: 90, down: 180, left: 270 }
const at = ([x, y]: Cell): Point => ({ x: 105 + x * 170, y: 140 + y * 150 })
const slot = (i: number): Point => ({ x: 58 + i * 90, y: 630 })

/** A thick arrow pointing the way, centred on p. */
function arrow(g: Phaser.GameObjects.Graphics, p: Point, dir: Dir, r: number, color: number) {
  const a = Phaser.Math.DegToRad(angles[dir])
  const points = [[0, -1], [0.95, 0], [0.38, 0], [0.38, 0.9], [-0.38, 0.9], [-0.38, 0], [-0.95, 0]].map(([x, y]) => ({
    x: p.x + r * (x! * Math.cos(a) - y! * Math.sin(a)),
    y: p.y + r * (x! * Math.sin(a) + y! * Math.cos(a)),
  }))
  g.fillStyle(color).fillPoints(points, true)
}

class Frog extends Phaser.Scene implements Controls {
  private task: 'free' | 'code' = 'free'
  private level = 1
  private leaves: { cell: Cell; parts: (Phaser.GameObjects.Ellipse | Phaser.GameObjects.Image)[] }[] = []
  private sunk: Cell[] = []
  private count!: Phaser.GameObjects.Text
  private board: Level = FREE
  private get slots() { return this.board.slots ?? MAX }
  private cell: Cell = FREE.start
  private got: number[] = []
  private program: Dir[] = []
  /** Index of the hop now running, or null when no program runs. */
  private current: number | null = null
  private failed: number | null = null
  private trail: Cell[] = []
  private done = false
  private hinted = false
  private interrupted = false
  private note = ''
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)').matches
  private pond!: Phaser.GameObjects.Graphics
  private pads!: Phaser.GameObjects.Container
  private feedback!: Phaser.GameObjects.Text
  private mistakes = 0
  private flies!: Phaser.GameObjects.Graphics
  private panel!: Phaser.GameObjects.Graphics
  private edge!: Phaser.GameObjects.Graphics
  private frog!: Phaser.GameObjects.Container
  private labels = new Map<Id, Phaser.GameObjects.Text>()
  private motion: Phaser.Tweens.Tween | null = null
  private wait: Phaser.Time.TimerEvent | null = null

  constructor(private port: SessionPort) { super('frog') }

  preload() {
    for (const [key, src] of Object.entries(pondArt)) this.load.image(key, asset(src))
  }

  create() {
    if (Object.keys(pondArt).some(key => !this.textures.exists(key))) {
      this.port.onError?.()
      return
    }
    this.add.image(0, 0, 'pond').setOrigin(0).setDisplaySize(W, H)
    this.pads = this.add.container().setDepth(1)
    this.pond = this.add.graphics().setDepth(1)
    this.feedback = this.add.text(952, 90, '', {
      fontFamily: '"Baloo 2", Nunito, sans-serif', fontSize: '39px', color: '#14555a',
      fontStyle: 'bold', stroke: '#fff4dc', strokeThickness: 10, align: 'center', wordWrap: { width: 450 },
    }).setOrigin(0.5).setDepth(4)
    this.count = this.add.text(952, 162, '', {
      fontFamily: '"Baloo 2", Nunito, sans-serif', fontSize: '32px', color: '#14555a',
      fontStyle: 'bold', stroke: '#fff4dc', strokeThickness: 8,
    }).setOrigin(0.5).setDepth(4)
    this.flies = this.add.graphics().setDepth(2)
    this.panel = this.add.graphics().setDepth(3)
    this.edge = this.add.graphics().setDepth(6)
    for (const [id, b] of Object.entries(buttons)) {
      if (!b.label) continue
      this.labels.set(id as Id, this.add.text(b.x, b.y + 40, b.label, {
        fontFamily: '"Baloo 2", Nunito, sans-serif', fontSize: '28px', fontStyle: 'bold', color: '#14555a',
      }).setOrigin(0.5).setDepth(4))
    }
    const face = this.add.image(0, 0, 'frog').setOrigin(0.5, 1)
    face.setScale(149 / face.height)
    this.frog = this.add.container(0, 0, [this.add.ellipse(0, -4, 96, 22, shade, 0.3), face]).setDepth(5)
    if (!this.still) {
      this.tweens.add({ targets: face, scaleY: face.scaleY * 0.95, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' })
      this.tweens.add({ targets: this.flies, y: -9, duration: 1100, yoyo: true, repeat: -1, ease: 'Sine.inOut' })
    }
    this.place()
    this.layout()
    this.draw()
    this.port.onReady?.(this)
    this.port.cue?.('frog.free')
    this.publish()
  }

  private stop() {
    this.motion?.remove()
    this.motion = null
    this.wait?.remove()
    this.wait = null
  }

  private place() {
    const p = at(this.cell)
    this.frog.setPosition(p.x, p.y + 28).setAlpha(1).setAngle(0)
  }

  /** The frog goes back to the first pad. The queued program stays. */
  private home() {
    this.stop()
    this.current = null
    this.cell = this.board.start
    this.got = []
    this.restore()
    this.place()
  }

  /** Every sunk pad floats up again. */
  private restore() {
    if (!this.sunk.length) return
    this.sunk = []
    for (const { parts } of this.leaves) {
      this.tweens.killTweensOf(parts)
      for (const part of parts) part.setAlpha(1)
    }
  }

  private sink(cell: Cell) {
    const leaf = this.leaves.find(l => same(l.cell, cell))
    if (!leaf || this.sunk.some(c => same(c, cell))) return
    this.sunk.push(cell)
    if (this.still) for (const part of leaf.parts) part.setAlpha(0)
    else this.tweens.add({ targets: leaf.parts, alpha: 0, duration: 450 })
    this.drawPond()
  }

  /** A red bar on the side of the pond the frog jumped over. It stays until the next action. */
  private markEdge([x, y]: Cell) {
    const g = this.edge.fillStyle(red)
    const p = at([x, y])
    if (x < 0) g.fillRoundedRect(6, p.y - 55, 16, 150, 8)
    else if (x >= COLS) g.fillRoundedRect(704, p.y - 55, 16, 150, 8)
    else if (y < 0) g.fillRoundedRect(p.x - 75, 52, 150, 16, 8)
    else g.fillRoundedRect(p.x - 75, 536, 150, 16, 8)
  }

  private draw() {
    this.drawPond()
    this.drawFlies()
    this.drawPanel()
  }

  /** The arrangement of pads changes only at the start of a level. */
  private layout() {
    this.restore()
    this.pads.removeAll(true)
    this.leaves = []
    for (const cell of this.board.pads) {
      const { x, y } = at(cell)
      const shadow = this.add.ellipse(x, y + 34, 153, 75, shade, 0.23)
      const leaf = this.add.image(x, y + 20, 'leaf').setDisplaySize(170, 170)
      this.pads.add([shadow, leaf])
      this.leaves.push({ cell, parts: [shadow, leaf] })
      if (same(this.board.home, cell)) this.pads.add(this.add.image(x, y - 12, 'lotus').setDisplaySize(125, 125))
    }
  }

  private drawPond() {
    const g = this.pond.clear()
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        if (onPad(this.board, [x, y]) && !this.sunk.some(c => same(c, [x, y]))) continue
        const p = at([x, y])
        g.lineStyle(4, cream, 0.5).strokeEllipse(p.x, p.y + 22, 92, 36).strokeEllipse(p.x, p.y + 22, 48, 18)
      }
    }
    for (const c of this.trail) g.fillStyle(gold).fillCircle(at(c).x, at(c).y + 30, 11)
  }

  private drawFlies() {
    const g = this.flies.clear()
    this.count.setText(this.board.sinking && !this.done ? `Đom đóm ${this.got.length}/${this.board.flies.length}` : '')
    this.board.flies.forEach((c, i) => {
      if (this.got.includes(i)) return
      const x = at(c).x + 44
      const y = at(c).y - 26
      g.fillStyle(0xfff3b0, 0.4).fillCircle(x, y, 30)
      g.fillStyle(cream).fillEllipse(x - 14, y - 12, 22, 14).fillEllipse(x + 14, y - 12, 22, 14)
      g.fillStyle(gold).fillCircle(x, y, 15).lineStyle(4, ink).strokeCircle(x, y, 15)
    })
  }

  private drawPanel() {
    const g = this.panel.clear()
    const code = this.task === 'code'
    for (const [key, b] of Object.entries(buttons)) {
      const id = key as Id
      const shown = !this.done && (isDir(id) || code)
      this.labels.get(id)?.setVisible(shown)
      if (!shown) continue
      const dim = this.current !== null || (code && (isDir(id) ? this.program.length >= this.slots : !this.program.length))
      g.fillStyle(shade, 0.3).fillRoundedRect(b.x - SIZE / 2, b.y - SIZE / 2 + 8, SIZE, SIZE, 30)
      g.fillStyle(id === 'run' ? gold : cream).fillRoundedRect(b.x - SIZE / 2, b.y - SIZE / 2, SIZE, SIZE, 30)
      g.lineStyle(6, ink).strokeRoundedRect(b.x - SIZE / 2, b.y - SIZE / 2, SIZE, SIZE, 30)
      if (isDir(id)) arrow(g, b, id, 44, ink)
      else if (id === 'run') g.fillStyle(ink).fillTriangle(b.x - 22, b.y - 48, b.x - 22, b.y + 12, b.x + 32, b.y - 18)
      else if (id === 'undo') {
        // A turning-back arrow, unlike the straight left direction.
        g.lineStyle(13, ink).beginPath().arc(b.x, b.y - 14, 26, Math.PI * 1.1, Math.PI * 2.45).strokePath()
        g.fillStyle(ink).fillTriangle(b.x - 46, b.y - 24, b.x - 6, b.y - 20, b.x - 30, b.y + 8)
      } else {
        g.lineStyle(14, ink).lineBetween(b.x - 25, b.y - 43, b.x + 25, b.y + 7).lineBetween(b.x + 25, b.y - 43, b.x - 25, b.y + 7)
      }
      if (dim) g.fillStyle(cream, 0.6).fillRoundedRect(b.x - SIZE / 2 + 3, b.y - SIZE / 2 + 3, SIZE - 6, SIZE - 6, 28)
    }
    if (!code) return
    for (let i = 0; i < this.slots; i++) {
      const p = slot(i)
      const dir = this.program[i]
      g.fillStyle(i === this.current ? gold : cream, dir ? 1 : 0.6).fillRoundedRect(p.x - 40, p.y - 40, 80, 80, 18)
      g.lineStyle(i === this.current || i === this.failed ? 9 : 4, i === this.failed ? red : ink)
        .strokeRoundedRect(p.x - 40, p.y - 40, 80, 80, 18)
      if (dir) arrow(g, p, dir, 27, ink)
    }
  }

  private publish() {
    const code = this.task === 'code'
    const goal = this.board.flies.length ? 'Gom hết đom đóm rồi về hoa sen' : 'Đưa ếch về hoa sen'
    const status = !code ? 'Chơi tự do. Chọn mũi tên để ếch nhảy'
      : this.done ? 'Giỏi quá, ếch về nhà rồi'
      : `${this.board.sinking ? 'Thử thách thêm' : `Thử thách ${this.level}`}. ${this.note.replace(/!?\n/, '. ') || goal}. Đã xếp ${this.program.length} trên ${this.slots} mũi tên`
    this.feedback.setText(code && !this.done ? this.note : '')
    this.port.onState?.({
      task: this.task, skill: 'sequencing', status,
      hinted: this.hinted, interrupted: this.interrupted, done: this.done,
      ...code && {
        ...(this.board.sinking ? { bonus: true } : { level: this.level }),
        prompt: this.done ? 'frog.success' : this.board.sinking ? 'frog.sink' : `frog.${this.level}`,
      },
    })
  }

  hitTest(x: number, y: number) {
    // Keep the hit while running. A null target would rearm a stationary palm on Đi.
    if (this.done) return null
    for (const [id, b] of Object.entries(buttons)) {
      if (this.task === 'free' && !isDir(id)) continue
      if (Math.abs(x - b.x) <= SIZE / 2 && Math.abs(y - b.y) <= SIZE / 2) return id
    }
    return null
  }

  isHolding() { return false }

  preview() {}

  dispatch(action: Action) {
    if (this.done) return
    if (action.kind === 'pause') {
      this.interrupted = true
      // A running program stops; the child starts it again with Run.
      if (this.current !== null) {
        this.home()
        this.note = 'Chọn Đi để thử lại'
        this.trail = []
        this.edge.clear()
        this.draw()
      }
    } else if (action.kind === 'select' && this.current === null) this.select(action.target)
    else return
    this.publish()
  }

  private select(id: string) {
    if (this.task === 'free') {
      if (isDir(id)) this.freeHop(id)
      return
    }
    if (isDir(id)) {
      if (this.program.length >= this.slots) {
        this.note = 'Hàng đã đầy. Chọn Đi hoặc Bớt 1'
        return
      }
      this.program.push(id)
    } else if (id === 'undo') this.program.pop()
    else if (id === 'clear') this.program = []
    else if (id !== 'run' || !this.program.length) return
    this.note = ''
    this.failed = null
    this.trail = []
    this.edge.clear()
    this.home()
    this.port.effect?.('pop')
    if (id === 'run') {
      this.note = 'Ếch đang đi'
      this.play(0, run(this.board, this.program))
    }
    this.draw()
  }

  private freeHop(dir: Dir) {
    const to = step(this.cell, dir)
    this.stop()
    this.place()
    if (!onPad(this.board, to)) {
      // Free play has no splash: a small wiggle says there is no pad there.
      if (!this.still) this.motion = this.tweens.add({ targets: this.frog, angle: 12, duration: 90, yoyo: true, repeat: 1 })
      return
    }
    const from = this.cell
    this.cell = to
    const fly = this.board.flies.findIndex(f => same(f, to))
    if (fly >= 0 && !this.got.includes(fly)) this.got.push(fly)
    const home = same(to, this.board.home)
    this.port.effect?.(home ? 'bell' : 'pop')
    // All fireflies come back after a visit home.
    if (home && this.got.length === this.board.flies.length) {
      this.sparkle()
      this.got = []
    }
    this.drawFlies()
    this.hop(from, to, () => {})
  }

  private hop(from: Cell, to: Cell, then: () => void) {
    const a = at(from)
    const b = at(to)
    // A splash off the edge should still be visible, even beside the controls.
    b.x = Phaser.Math.Clamp(b.x, 76, 662)
    b.y = Phaser.Math.Clamp(b.y, 125, 490)
    if (this.still) {
      this.frog.setPosition(b.x, b.y + 28)
      this.wait = this.time.delayedCall(500, then)
      return
    }
    // Leave headroom when jumping sideways across the top row.
    const arc = Math.min(a.y, b.y) <= 140 ? 18 : 70
    this.motion = this.tweens.addCounter({
      from: 0, to: 1, duration: 520,
      onUpdate: tween => {
        const v = tween.getValue() ?? 0
        this.frog.setPosition(a.x + (b.x - a.x) * v, a.y + 28 + (b.y - a.y) * v - Math.sin(v * Math.PI) * arc)
      },
      onComplete: then,
    })
  }

  private play(i: number, result: ReturnType<typeof run>) {
    const next = result.steps[i]
    if (!next) return this.finish(result)
    const from = this.cell
    this.current = i
    this.cell = next.cell
    this.drawPanel()
    if (this.board.sinking) this.sink(from)
    this.hop(from, next.cell, () => {
      this.got = next.got
      this.drawFlies()
      if (!next.water) {
        this.trail.push(next.cell)
        this.drawPond()
        this.port.effect?.('pop')
      } else {
        this.frog.setAlpha(0.45)
        if (!inPond(next.cell)) this.markEdge(next.cell)
      }
      // A short rest so the child can match the lit arrow with the hop.
      this.wait = this.time.delayedCall(next.water ? 800 : 220, () => this.play(i + 1, result))
    })
  }

  private finish(result: ReturnType<typeof run>) {
    const { steps, end } = result
    if (end === 'home') {
      this.current = null
      this.done = true
      this.draw()
      this.port.effect?.('bell')
      this.port.cue?.('frog.success')
      this.sparkle()
    } else {
      this.failed = end === 'short' ? null : steps.length - 1
      this.note = end === 'sunk' ? `Lá chìm ở bước ${steps.length}. Thử đường khác!`
        : end === 'water' && this.board.sinking ? `Rơi ở bước ${steps.length}. Thử đường khác!`
        : end === 'water' ? `Tõm! Sửa bước ${steps.length}`
        : steps.at(-1) && same(steps.at(-1)!.cell, this.board.home) ? 'Còn đom đóm chưa gom' : 'Chưa tới hoa sen!'
      if (!this.board.sinking && ++this.mistakes >= 2) {
        this.hinted = true
        this.note += `\n${hint(this.level, this.program, result)}`
      }
      this.home()
      this.draw()
    }
    this.publish()
  }

  private clearStars() {
    for (const star of this.children.getAll('name', 'celebration')) {
      this.tweens.killTweensOf(star)
      star.destroy()
    }
  }

  private sparkle() {
    this.clearStars()
    const p = at(this.board.home)
    for (let i = 0; i < 9; i++) {
      const a = i * Math.PI * 2 / 9
      const star = this.add.star(p.x + Math.cos(a) * 80, p.y + Math.sin(a) * 70, 5, 10, 23, gold)
        .setStrokeStyle(3, cream).setDepth(6).setName('celebration')
      this.time.delayedCall(1800, () => star.destroy())
      if (!this.still) {
        this.tweens.add({ targets: star, x: star.x + Math.cos(a) * 80, y: star.y + Math.sin(a) * 80, alpha: 0, duration: 1400 })
      }
    }
  }

  /** A fresh challenge at the level the child picked (1..6). Only from free play or a finished round. */
  next(level = 1) {
    if (this.task === 'code' && !this.done) return
    this.level = clampLevel(level)
    this.begin(LEVELS[this.level - 1]!, `frog.${this.level}`)
  }

  /** The optional sinking-pad challenge. Same entry rule as next. */
  startBonus() {
    if (this.task === 'code' && !this.done) return
    this.begin(SINK, 'frog.sink')
  }

  private begin(board: Level, cue: string) {
    this.task = 'code'
    this.board = board
    this.feedback.setY(this.board.sinking ? 72 : 90)
    this.program = [...this.board.program]
    this.failed = null
    this.trail = []
    this.edge.clear()
    this.mistakes = 0
    this.note = this.program.length ? 'Thử Đi rồi sửa lỗi' : ''
    this.layout()
    this.done = this.hinted = this.interrupted = false
    this.clearStars()
    this.home()
    this.draw()
    this.port.cue?.(cue)
    this.publish()
  }
}

export const createFrog = (port: SessionPort) => new Frog(port)

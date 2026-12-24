import Phaser from 'phaser'
import type { SessionPort } from '../../runtime/contract'
import { Adventure, gold, paper, teal, type Point } from '../adventure'
import { LEVELS, rotate, trace, type Dir, type Puzzle } from './rules'

const vectors = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
] as const

/** Straight track or a quarter-circle tangent to both edge midpoints. */
function path(c: Point, radius: number, from: Dir, to: Dir) {
  const [ax, ay] = vectors[from],
    [bx, by] = vectors[to]
  if (Math.abs(from - to) === 2)
    return [from, to].map((d) => ({
      x: c.x + radius * vectors[d][0],
      y: c.y + radius * vectors[d][1],
    }))
  return Array.from({ length: 17 }, (_, i) => {
    const t = (i * Math.PI) / 32
    return {
      x: c.x + radius * (ax * (1 - Math.sin(t)) + bx * (1 - Math.cos(t))),
      y: c.y + radius * (ay * (1 - Math.sin(t)) + by * (1 - Math.cos(t))),
    }
  })
}

class Rail extends Adventure {
  private puzzle!: Puzzle
  private history: Puzzle[] = []
  private stopped = -1
  private result = ''
  private moving?: Phaser.Tweens.Tween
  private ball!: Phaser.GameObjects.Graphics
  private origin!: Point
  private size = 0

  constructor(port: SessionPort) {
    super(port, 'rail', 'roll', 'engineering')
  }

  protected reset() {
    this.history = []
    this.stopped = -1
    this.result = ''
    this.puzzle = LEVELS[(this.level || 2) - 1]!
    // Replays change the initial angles.
    if (this.round % 2) {
      const i = this.puzzle.tiles.findIndex((t) => t && !t.fixed)
      const next = rotate(this.puzzle, i)
      this.puzzle = trace(next).end === 'win' ? rotate(rotate(next, i), i) : next
    }
  }

  protected status() {
    return `Đã xoay ${this.history.length} lần. ${this.locked ? 'Bi đang lăn' : this.result}`
  }

  private center(i: number) {
    return {
      x: this.origin.x + (i % this.puzzle.cols) * this.size,
      y: this.origin.y + Math.floor(i / this.puzzle.cols) * this.size,
    }
  }

  protected draw() {
    const p = this.puzzle
    this.size = this.tall
      ? Math.min(245, 886 / p.cols)
      : Math.min(207, (this.done ? 450 : this.level ? 500 : 324) / p.rows)
    const r = this.size / 2
    const cy = this.tall ? (this.level ? 674 : 773) : this.done ? 254 : this.level ? 285 : 379
    this.origin = { x: 600 - (p.cols - 1) * r, y: cy - (p.rows - 1) * r }
    const { x, y } = this.origin
    const left = x - r,
      right = 1200 - left
    const start = { x: left - 76, y: y + this.size * p.entry }
    const end = { x: right + 76, y: y + this.size * p.exit }
    this.plate(600, cy, p.cols * this.size + 24, p.rows * this.size + 24, 0x956545, 0xf2cf8f)
    p.tiles.forEach((t, i) => {
      const c = this.center(i)
      const g = this.pen()
      g.fillStyle(t ? (t.fixed ? 0xe4c397 : paper) : 0xb28055).fillRoundedRect(
        c.x - r + 4,
        c.y - r + 4,
        this.size - 8,
        this.size - 8,
        17,
      )
      if (!t) return
      if (!t.fixed) this.zone('tile' + i, c.x, c.y, this.size - 9, this.size - 9)
      else for (const d of [-1, 1]) g.fillStyle(0x946040).fillCircle(c.x + d * (r - 21), c.y - r + 21, 7)
      const pts = path(c, r + 0.5, ...t.ports)
      for (const [width, color] of [
        [0.71, 0x70402c],
        [0.57, 0xf5ae56],
        [0.32, 0x8d512b],
      ] as const)
        g.lineStyle(r * width, color).strokePoints(pts)
      if (p.stars.includes(i)) {
        const star = this.add.star(c.x, c.y, 5, 15, 33, gold).setStrokeStyle(4, 0x974723)
        // Keep the star on the same layer as the turn and under the rolling ball.
        g.parentContainer.add(star)
      }
    })
    if (this.stopped >= 0) {
      const c = this.center(this.stopped)
      this.pen()
        .lineStyle(10, 0xc0452e)
        .strokeRoundedRect(c.x - r + 6, c.y - r + 6, this.size - 12, this.size - 12, 17)
    }
    this.plate(start.x, start.y, 116, 106, 0xffd779)
    this.art('basket', end.x, end.y + 8, 139)
    this.ball = this.pen()
    this.ball.fillStyle(0x603b20, 0.28).fillEllipse(0, 18, 76, 44)
    this.ball
      .fillStyle(teal)
      .fillCircle(0, 0, 37)
      .fillStyle(0x26b1a4)
      .fillCircle(0, -4, 31)
      .fillStyle(0xfffce1)
      .fillCircle(-10, -16, 9)
    const at = !this.locked && this.result === 'Bi vào giỏ' ? end : start
    this.ball.setPosition(at.x, at.y)
    if (this.done) return
    const row = this.tall ? 1308 : 631
    this.button(
      'undo',
      this.tall ? 274 : 325,
      row,
      'Lùi',
      this.tall ? 315 : 213,
      !!this.history.length && !this.locked,
    )
    this.button('go', this.tall ? 852 : 880, row, 'Thả bi', this.tall ? 364 : 244, !this.locked)
    if (p.stars.length) this.label(600, row, `${p.stars.length} sao`, 46, 210).setStroke('#fff6df', 10)
    else this.art('nova', 600, row, 116)
  }

  protected cancelMotion() {
    this.moving?.stop()
    this.locked = false
  }

  protected select(id: string) {
    if (id === 'go') return this.runBall()
    if (id === 'undo') this.puzzle = this.history.pop()!
    else {
      this.history.push(this.puzzle)
      this.puzzle = rotate(this.puzzle, Number(id.slice(4)))
    }
    this.stopped = -1
    this.result = ''
    this.port.effect?.('pop')
    this.show(this.level ? String(this.level) : 'free', false)
  }

  private runBall() {
    const result = trace(this.puzzle)
    this.result = ''
    this.locked = true
    this.stopped = -1
    this.show()
    const route: Point[] = [
      { x: this.ball.x, y: this.ball.y },
      { x: this.origin.x - this.size / 2, y: this.ball.y },
    ]
    for (const step of result.steps)
      route.push(...path(this.center(step.index), this.size / 2, step.enter, step.leave).slice(1))
    if (result.end !== 'gap') route.push({ x: 1200 - this.origin.x + this.size / 2 + 76, y: route.at(-1)!.y })
    const complete = () => {
      this.locked = false
      this.result = result.end === 'win' ? 'Bi vào giỏ' : result.end === 'gap' ? 'Ray chưa nối' : 'Còn thiếu sao'
      if (result.end === 'win') return this.finish()
      this.stopped = result.stop
      this.hinted = true
      this.show(result.end)
      this.ball.setPosition(route.at(-1)!.x, route.at(-1)!.y)
    }
    if (this.still) return complete()
    // Integrate length along the drawn line so bends and straight rails share one speed.
    const lengths = [0]
    for (let i = 1; i < route.length; i++) {
      const a = route[i - 1]!,
        b = route[i]!
      lengths.push(lengths[i - 1]! + Math.hypot(b.x - a.x, b.y - a.y))
    }
    const length = lengths.at(-1)!
    this.moving = this.tweens.addCounter({
      from: 0,
      to: length,
      duration: length * 1.6,
      ease: 'Sine.inOut',
      onUpdate: (tween) => {
        const d = tween.getValue() ?? 0
        const i = lengths.findIndex((n) => n >= d)
        if (i < 1) return
        const a = route[i - 1]!,
          b = route[i]!,
          t = (d - lengths[i - 1]!) / (lengths[i]! - lengths[i - 1]!)
        this.ball.setPosition(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t).setRotation(d / 37)
      },
      onComplete: complete,
    })
  }
}

export const createRail = (port: SessionPort) => new Rail(port)

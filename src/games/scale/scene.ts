import { fitBoard } from '../boardDisplay'
import Phaser from 'phaser'
import type { Action, Controls, SessionPort } from '../../runtime/contract'
import { preloadArt, prepareArt } from '../art'
import { check, clampLevel, freeRow, pairKey, pairsPuzzle, puzzle, beamAngle, total, type Pan, type Puzzle, type Verdict } from './rules'

const PIVOT = { x: 600, y: 200 }
const ARM = 290
const DROP = 200
const INK = '#17494d'
const cream = 0xfff4dc
const teal = 0x17494d
const bell = { x: 105, y: 95 }
const rowY = 625
const sides = { left: 'trái', right: 'phải' }
const free: Puzzle = { fixed: { left: [], right: [] }, row: freeRow, need: { left: null, right: null }, pairs: 1 }

class Scale extends Phaser.Scene implements Controls {
  private task: 'free' | 'balance' = 'free'
  private level = 1
  private round = -1
  private bonus = false
  private bonusRound = -1
  private board = free
  private on = new Set<number>()
  private found: string[] = []
  private verdict: Verdict | null = null
  private done = false
  private hinted = false
  private interrupted = false
  private lean = { value: 0 }
  private readonly still = matchMedia('(prefers-reduced-motion: reduce)').matches
  private beam!: Phaser.GameObjects.Graphics
  private pans!: Record<Pan, Phaser.GameObjects.Container>
  private ui!: Phaser.GameObjects.Container
  private rabbit!: Phaser.GameObjects.Image

  constructor(private port: SessionPort) { super('scale') }

  preload() { preloadArt(this, { playthings: false }) }

  create() {
    if (!prepareArt(this, { playthings: false })) {
      this.port.onError?.()
      return
    }
    fitBoard(this)
    this.add.image(0, 0, 'valley').setOrigin(0).setDisplaySize(1200, 720)
    // Wooden stand with a soft shadow.
    const stand = this.add.graphics()
    stand.fillStyle(0x5e3b25, 0.25).fillEllipse(600, 512, 310, 40)
    stand.fillStyle(0xa4683c).fillRoundedRect(580, PIVOT.y, 40, 300, 14).fillRoundedRect(480, 480, 240, 34, 16)
    stand.fillStyle(0xf3c993, 0.7).fillRoundedRect(587, PIVOT.y + 16, 9, 250, 4).fillRoundedRect(496, 485, 208, 7, 3)
    this.rabbit = this.add.image(78, 520, 'toys', 'bong').setOrigin(0.5, 1)
    this.rabbit.setScale(120 / this.rabbit.width)
    this.beam = this.add.graphics()
    this.pans = { left: this.add.container(), right: this.add.container() }
    this.ui = this.add.container()
    this.layout()
    this.port.onReady?.(this)
    this.port.cue?.('scale.free')
    this.publish()
  }

  private text(x: number, y: number, value: string, size: number) {
    return this.add.text(x, y, value, {
      resolution: 2, fontFamily: '"Baloo 2", Nunito, sans-serif', fontSize: `${size}px`, fontStyle: 'bold', color: INK,
    }).setOrigin(0.5)
  }

  /** A painted basket with carrots and its number on a cream tag. */
  private basket(x: number, y: number, value: number, size: number) {
    // The numeral is the quantity. One carrot on each tag identifies the unit.
    const carrot = this.add.image(-size * 0.18, -size * 0.22, 'toys', 'carrot').setAngle(-24)
    carrot.setScale(size * 0.53 / carrot.width)
    const body = this.add.image(0, size * 0.02, 'toys', 'basket')
    body.setScale(size / body.width)
    const tag = this.add.graphics()
    tag.fillStyle(cream).fillCircle(0, size * 0.08, size * 0.24).lineStyle(4, teal).strokeCircle(0, size * 0.08, size * 0.24)
    return this.add.container(x, y, [body, carrot, tag, this.text(0, size * 0.08, String(value), size * 0.32)])
  }

  private slotX(i: number) { return 600 + (i - (this.board.row.length - 1) / 2) * 180 }

  private button(x: number, y: number, w: number, h: number, active: boolean) {
    const g = this.add.graphics()
    g.fillStyle(0x5e3b25, 0.25).fillRoundedRect(x - w / 2, y - h / 2 + 8, w, h, 28)
    g.fillStyle(active ? 0xffd76a : cream).fillRoundedRect(x - w / 2, y - h / 2, w, h, 28)
    g.lineStyle(active ? 9 : 5, teal).strokeRoundedRect(x - w / 2, y - h / 2, w, h, 28)
    return g
  }

  /** Redraws everything that depends on the choice of baskets. */
  private layout() {
    this.ui.removeAll(true)
    const challenge = this.task === 'balance'
    const totals = !challenge || this.verdict !== null || this.done
    for (const pan of ['left', 'right'] as const) {
      const items = [...this.board.fixed[pan].map(value => ({ value, fixed: true })),
        ...this.board.row.filter((b, i) => b.pan === pan && this.on.has(i)).map(b => ({ value: b.value, fixed: false }))]
      const box = this.pans[pan]
      box.removeAll(true)
      const g = this.add.graphics()
      g.lineStyle(5, 0x7d4a2a).lineBetween(0, -DROP, -150, 0).lineBetween(0, -DROP, 150, 0)
      g.fillStyle(0x7d4a2a).fillRoundedRect(-165, 4, 330, 26, 13)
      g.fillStyle(0xdca36a).fillRoundedRect(-165, -4, 330, 20, 10)
      box.add(g)
      items.forEach((item, i) => box.add(
        this.basket((i - (items.length - 1) / 2) * 104, -48, item.value, 104).setAlpha(item.fixed ? 1 : 0.98)))
      if (totals) box.add(this.text(0, 58, String(total(this.board, this.on, pan)), 46).setStroke('#fff4dc', 10))
    }
    if (!(this.bonus && this.done)) this.board.row.forEach((b, i) => {
      const x = this.slotX(i)
      this.ui.add(this.button(x, rowY, 150, 160, this.on.has(i)))
      this.ui.add(this.basket(x, rowY + 2, b.value, 124))
      // The arrow shows the pan this basket goes to.
      const s = b.pan === 'left' ? -1 : 1
      const arrow = this.add.graphics().fillStyle(teal)
      arrow.fillPoints([[66, 0], [44, -16], [44, -6], [22, -6], [22, 6], [44, 6], [44, 16]]
        .map(([dx, dy]) => ({ x: x + s * dx!, y: rowY - 58 + dy! })), true)
      this.ui.add(arrow)
    })
    if (challenge) {
      this.ui.add(this.button(bell.x, bell.y, 160, 140, false))
      const icon = this.add.image(bell.x, bell.y, 'toys', 'bell')
      this.ui.add(icon.setScale(112 / icon.height))
      if (this.bonus) this.equalities()
      const message = this.message()
      if (message) this.ui.add(this.text(600, this.bonus ? 112 : 80, message, 36).setStroke('#fff4dc', 12))
    }
    this.swing()
  }

  /** Bonus: the count and one card for each equality, in a row above the feedback. */
  private equalities() {
    const { pairs } = this.board
    this.ui.add(this.text(300, 44, `${this.found.length}/${pairs}`, 36).setStroke('#fff4dc', 10))
    for (let i = 0; i < pairs; i++) {
      const x = 480 + i * 230
      const known = this.found[i]
      const card = this.add.graphics()
      card.fillStyle(cream).fillRoundedRect(x - 108, 16, 216, 56, 18)
      card.lineStyle(known ? 5 : 3, teal).strokeRoundedRect(x - 108, 16, 216, 56, 18)
      this.ui.add([card, this.text(x, 44, known ?? '?', 32)])
    }
  }

  private message() {
    const { need, pairs } = this.board
    if (this.done) return 'Cân bằng rồi!'
    if (this.verdict === 'count') {
      return (['left', 'right'] as const).filter(p => need[p]).map(p => `Chọn ${need[p]} giỏ bên ${sides[p]}`).join(', ')
    }
    if (this.verdict === 'heavy') return 'Bên trái đang nặng hơn'
    if (this.verdict === 'light') return 'Bên phải đang nặng hơn'
    if (this.verdict === 'repeat') return this.bonus
      ? 'Cặp này có rồi. Tìm cặp khác'
      : `Cặp này có rồi. ${this.found[0]} = ${this.board.fixed.right[0]}`
    if (this.bonus) return this.on.size === 2 ? 'Rung chuông để kiểm tra' : this.found.length ? 'Tìm cặp khác' : ''
    if (pairs > 1 && this.found.length) return `Đã có ${this.found[0]} = ${this.board.fixed.right[0]}. Tìm cặp khác`
    return ''
  }

  private swing() {
    const to = beamAngle(total(this.board, this.on, 'left'), total(this.board, this.on, 'right'))
    this.tweens.killTweensOf(this.lean)
    if (this.still) {
      this.lean.value = to
      this.draw()
    } else {
      this.draw()
      this.tweens.add({ targets: this.lean, value: to, duration: 500, ease: 'Back.out', onUpdate: () => this.draw() })
    }
  }

  private draw() {
    const dx = Math.cos(this.lean.value) * ARM
    const dy = Math.sin(this.lean.value) * ARM
    const g = this.beam.clear()
    g.lineStyle(24, 0x7d4a2a).lineBetween(PIVOT.x - dx, PIVOT.y - dy, PIVOT.x + dx, PIVOT.y + dy)
    g.lineStyle(12, 0xdca36a).lineBetween(PIVOT.x - dx, PIVOT.y - dy, PIVOT.x + dx, PIVOT.y + dy)
    g.fillStyle(cream).fillCircle(PIVOT.x, PIVOT.y, 22).lineStyle(6, teal).strokeCircle(PIVOT.x, PIVOT.y, 22)
    this.pans.left.setPosition(PIVOT.x - dx, PIVOT.y - dy + DROP)
    this.pans.right.setPosition(PIVOT.x + dx, PIVOT.y + dy + DROP)
  }

  private publish() {
    const challenge = this.task === 'balance'
    const pan = (p: Pan) => [...this.board.fixed[p], ...this.board.row.filter((b, i) => b.pan === p && this.on.has(i)).map(b => b.value)]
      .join(' và ') || 'trống'
    this.port.onState?.({
      task: this.task, skill: 'arithmetic',
      status: [challenge ? '' : 'Chơi tự do', `Đĩa trái: ${pan('left')}`, `Đĩa phải: ${pan('right')}`,
        this.bonus ? `Đã tìm ${this.found.length}/${this.board.pairs}${this.found.length ? `: ${this.found.join(', ')}` : ''}` : '',
        challenge ? this.message() : '']
        .filter(Boolean).join('. '),
      hinted: this.hinted, interrupted: this.interrupted, done: this.done,
      ...challenge && { prompt: this.done ? 'scale.success' : this.bonus ? 'scale.pairs' : `scale.${this.level}` },
      ...challenge && (this.bonus ? { bonus: true } : { level: this.level }),
    })
  }

  hitTest(x: number, y: number) {
    if (this.done) return null
    if (this.task === 'balance' && Math.abs(x - bell.x) <= 80 && Math.abs(y - bell.y) <= 70) return 'bell'
    const i = this.board.row.findIndex((_, n) => Math.abs(x - this.slotX(n)) <= 75 && Math.abs(y - rowY) <= 80)
    return i < 0 ? null : `basket-${i}`
  }

  isHolding() { return false }

  preview() {}

  dispatch(action: Action) {
    if (this.done) return
    if (action.kind === 'pause') {
      if (this.task === 'balance') this.interrupted = true
    } else if (action.kind !== 'select') return
    else if (action.target === 'bell' && this.task === 'balance') this.ring()
    else {
      const i = Number(/^basket-(\d)$/.exec(action.target)?.[1] ?? NaN)
      if (!this.board.row[i]) return
      if (!this.on.delete(i)) {
        // Keep within the allotted spaces. Replace the oldest choice on a full pan.
        const pan = this.board.row[i].pan
        const limit = this.board.need[pan]
        const onPan = [...this.on].filter(id => this.board.row[id]!.pan === pan)
        if (limit && onPan.length >= limit) this.on.delete(onPan[0]!)
        this.on.add(i)
      }
      this.verdict = null
      this.port.effect?.('pop')
      this.layout()
    }
    this.publish()
  }

  private ring() {
    this.port.effect?.('bell')
    this.verdict = check(this.board, this.on, this.found)
    if (this.verdict === 'first') {
      this.found.push(pairKey(this.board, this.on))
      this.on.clear()
      this.verdict = null
    } else if (this.verdict === 'solved') {
      if (this.bonus) this.found.push(pairKey(this.board, this.on))
      this.done = true
      this.port.cue?.('scale.success')
      if (!this.still) this.tweens.add({ targets: this.rabbit, y: 485, duration: 220, yoyo: true, repeat: 2 })
    } else {
      this.hinted = true
    }
    this.layout()
  }

  next(level = 1) {
    if (this.task === 'balance' && !this.done) return
    this.level = clampLevel(level)
    this.bonus = false
    this.start(puzzle(this.level, ++this.round), `scale.${this.level}`)
  }

  startBonus() {
    if (this.task === 'balance' && !this.done) return
    this.bonus = true
    this.start(pairsPuzzle(++this.bonusRound), 'scale.pairs')
  }

  private start(board: Puzzle, cue: string) {
    this.task = 'balance'
    this.board = board
    this.on.clear()
    this.found = []
    this.verdict = null
    this.done = this.hinted = this.interrupted = false
    this.tweens.killTweensOf(this.rabbit)
    this.rabbit.setY(520)
    this.layout()
    this.port.cue?.(cue)
    this.publish()
  }
}

export const createScale = (port: SessionPort) => new Scale(port)

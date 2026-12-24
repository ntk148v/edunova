import type { SessionPort } from '../../runtime/contract'
import { Adventure, paper, teal, gold } from '../adventure'
import { check, cells, puzzle, water, type Puzzle } from './rules'
import { tick } from '../marks'

const blue = 0x126c97,
  red = 0xab432f

class Garden extends Adventure {
  private board!: Puzzle
  private history: number[] = []
  private latest: number[] = []

  constructor(port: SessionPort) {
    super(port, 'garden', 'water', 'reasoning')
  }

  protected reset() {
    this.history = []
    this.latest = []
    this.board = this.level ? puzzle(this.level, this.round) : { rows: 2, cols: 2, need: [2, 2, 2, 2] }
  }

  protected status() {
    const got = water(this.board, this.history)
    return `Đã tưới ${this.history.length} lần. Nước từng ô. ${got.map((v, i) => v + '/' + this.board.need[i]).join(', ')}`
  }

  private cloud(x: number, y: number, i: number, vertical: boolean, size: number, enabled: boolean) {
    const g = this.pen().setPosition(x, y).setScale(size)
    g.fillStyle(blue).fillRoundedRect(-70, -38, 140, 95, 38)
    g.fillStyle(0xc2f0fc).fillRoundedRect(-70, -49, 140, 95, 38)
    for (const [cx, cy, r] of [
      [-40, -13, 31],
      [0, -29, 43],
      [42, -10, 30],
    ] as const)
      g.fillStyle(0xfffefa).fillCircle(cx, cy, r)
    const arrow = this.pen()
      .setPosition(x, y)
      .setScale(size)
      .setAngle(vertical ? 90 : 0)
    arrow.fillStyle(teal).fillPoints(
      [
        [-34, -9],
        [4, -9],
        [4, -27],
        [37, 0],
        [4, 27],
        [4, 9],
        [-34, 9],
      ].map(([x, y]) => ({ x: x!, y: y! })),
      true,
    )
    if (enabled) this.zone(String(i), x, y, 157 * size, 143 * size)
    else {
      g.setAlpha(0.56)
      arrow.setAlpha(0.56)
    }
  }

  protected draw() {
    const p = this.board,
      got = water(p, this.history)
    const over = check(p, this.history) === 'over'
    const free = !this.level
    const dx = this.tall ? 282 : 219
    const dy = this.tall ? 260 : this.done ? 158 : free ? 166 : 180
    const x0 = (this.done ? 600 : this.tall ? 735 : 562) - ((p.cols - 1) * dx) / 2
    const top = this.tall ? (free ? 443 : 151) : free ? 272 : 84
    const scale = this.tall ? 1.52 : free ? 0.88 : 1
    // After the last drop, leave the bottom row clear for the next-level button.
    const y0 = this.done ? (this.tall ? 664 : 252) - ((p.rows - 1) * dy) / 2 : top + dy
    if (!this.done) {
      const enabled = !over && (this.level > 0 || this.history.length < 4)
      for (let r = 0; r < p.rows; r++) this.cloud(x0 - dx, y0 + dy * r, r, false, scale, enabled)
      for (let c = 0; c < p.cols; c++) this.cloud(x0 + dx * c, top, p.rows + c, true, scale, enabled)
    }
    const size = this.tall ? 1.35 : free || this.done ? 0.91 : 1
    p.need.forEach((need, i) => {
      const x = x0 + (i % p.cols) * dx,
        y = y0 + Math.floor(i / p.cols) * dy
      const count = got[i]!,
        excess = count > need,
        ready = count === need
      const g = this.plate(
        x,
        y,
        199 * size,
        155 * size,
        excess ? 0xffe5ce : ready ? 0xe3f5bd : paper,
        excess ? red : this.latest.includes(i) ? gold : 0xfff6df,
      )
      const plant = this.pen().setPosition(x, y).setScale(size)
      const h = ready || excess ? 51 : count ? 34 : 14
      plant.fillStyle(0x92633d).fillEllipse(0, 23, 131, 30)
      plant.lineStyle(9, 0x297442).lineBetween(0, 23, 0, 20 - h)
      for (const sign of [-1, 1]) {
        this.pen()
          .setPosition(x + sign * 19 * size, y + (21 - h * 0.54) * size)
          .setScale(size)
          .setAngle(sign * -28)
          .fillStyle(0x398644)
          .fillEllipse(0, 0, 49, 25)
          .fillStyle(0x74b943)
          .fillEllipse(0, -4, 43, 17)
      }
      if (ready || excess) {
        const flower = this.art('lotus', x, y - 35 * size, 89 * size)
        if (this.latest.includes(i) && !this.still)
          this.tweens.add({
            targets: flower,
            scale: { from: flower.scaleX * 0.6, to: flower.scaleX },
            duration: 270,
            ease: 'Back.out',
          })
      }
      if (excess) {
        plant.fillStyle(0x479cc4).fillEllipse(0, 30, 144, 23)
        this.label(x, y + 50 * size, 'Thừa', 35 * size, 145 * size, '#97371d')
      } else if (!need) tick(g, x, y + 53 * size, teal)
      else
        for (let j = 0; j < need; j++) {
          const drop = this.pen()
            .setPosition(x + (j - (need - 1) / 2) * 40 * size, y + 53 * size)
            .setScale(size)
          drop.fillStyle(blue).fillCircle(0, 3, 15).fillTriangle(-13, -4, 0, -21, 13, -4)
          drop
            .fillStyle(j < count ? 0x43bfe9 : paper)
            .fillCircle(0, 3, 10)
            .fillTriangle(-9, -1, 0, -14, 9, -1)
          if (j < count) drop.fillStyle(0xffffff).fillCircle(-4, 0, 3)
        }
    })
    if (this.done) return
    const x = this.tall ? 600 : 1023,
      y = this.tall ? 1315 : free ? 465 : 365
    if (!this.tall) this.art('bong', x, y - 136, 172)
    const n = got.filter((v, i) => v === p.need[i]).length
    this.label(
      this.tall ? 325 : x,
      y,
      `${n}/${p.need.length} hoa`,
      this.tall ? 80 : 47,
      this.tall ? 470 : 275,
    ).setStroke('#fff6df', 12)
    this.button(
      'undo',
      this.tall ? 859 : x,
      this.tall ? y : y + 120,
      'Lùi',
      this.tall ? 320 : 225,
      !!this.history.length,
    )
  }

  protected select(id: string) {
    if (id === 'undo') {
      this.history.pop()
      this.latest = []
    } else {
      const i = Number(id)
      this.history.push(i)
      this.latest = cells(this.board, i)
    }
    this.port.effect?.('pop')
    switch (check(this.board, this.history)) {
      case 'over':
        this.hinted = true
        return this.show('over')
      case 'win':
        return this.finish()
      case 'more':
        return this.show(this.level ? String(this.level) : 'free', false)
    }
  }
}
export const createGarden = (port: SessionPort) => new Garden(port)

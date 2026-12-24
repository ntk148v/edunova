import Phaser from 'phaser'
import { has, LEVELS, phase, type Friend, type Question, type State } from './rules'

export const names: Record<Friend, string> = {
  A: 'Bông', B: 'Gà', C: 'Trâu', D: 'Vịt lớn', E: 'Ếch', F: 'Vịt con',
}
export const labels: Record<Question, string> = { bell: 'Chuông', leaf: 'Lá', bridge: 'Cầu', frog: 'Ếch' }
const animals = { A: 'bong', B: 'chick', C: 'buffalo', D: 'duck', E: 'frog', F: 'duck' }
const cream = 0xfff6df, gold = 0xffce55, ink = 0x164947, wood = 0x875337
const shadow = 0x59351c, white = 0xfffdf4, coral = 0xab422d
const type = '"Baloo 2", Nunito, sans-serif'

export type Target = Friend | Question | 'undo'
type Spot = { id: Target; x: number; y: number; w: number; h: number }
type Group = Phaser.GameObjects.Container
const messages = { ask: 'Chọn thẻ hỏi', hide: 'Úp hình không khớp', pick: 'Chọn bạn còn lại', stuck: 'Lùi một câu', done: 'Tìm thấy rồi!' }

/** Each card keeps its place when flipped. Hit areas are built with the drawing. */
export class Board {
  private spots: Spot[] = []
  private layer: Group
  private tall = false
  private still = matchMedia('(prefers-reduced-motion: reduce)').matches
  constructor(private scene: Phaser.Scene) {
    this.layer = scene.add.container()
  }

  hit(x: number, y: number) {
    // Both pointer and hand report a normalized 1200 × 720 frame.
    const localY = this.tall ? y * 1500 / 720 : y
    return this.spots.find(s => Math.abs(s.x - x) <= s.w / 2 && Math.abs(s.y - localY) <= s.h / 2)?.id ?? null
  }

  private group(x: number, y: number, scale = 1) {
    const box = this.scene.add.container(x, y).setScale(scale)
    this.layer.add(box)
    return box
  }

  private pen(box: Group) {
    const g = this.scene.add.graphics()
    box.add(g)
    return g
  }

  private label(box: Group, x: number, y: number, text: string, size: number, width: number, color = '#164947') {
    const caption = this.scene.add.text(x, y, text, {
      fontFamily: type, fontSize: size, fontStyle: 'bold', color, padding: { top: 6, bottom: 5 },
    }).setOrigin(0.5)
    caption.setScale(Math.min(1, width / caption.width))
    box.add(caption)
  }

  private picture(box: Group, x: number, y: number, frame: string, size: number) {
    const animal = ['chick', 'buffalo', 'duck', 'frog'].includes(frame)
    const img = frame === 'lotus' ? this.scene.add.image(x, y, 'lotus')
      : this.scene.add.image(x, y, animal ? 'playthings' : 'toys', frame)
    img.setScale(size / Math.max(img.width, img.height))
    box.add(img)
    return img
  }

  private paper(box: Group, w: number, h: number, color: number, edge: number) {
    const g = this.pen(box)
    g.fillStyle(shadow, 0.26).fillRoundedRect(-w / 2, -h / 2 + 10, w, h, 32)
    g.fillStyle(color).fillRoundedRect(-w / 2, -h / 2, w, h, 32)
    g.lineStyle(7, edge).strokeRoundedRect(-w / 2, -h / 2, w, h, 32)
    return g
  }

  private bridge(box: Group, x: number, y: number, width: number) {
    const g = this.pen(box)
    // Water and a curved handrail distinguish the crossing from a wooden bench.
    g.lineStyle(6, 0x439eae)
    for (let i = -2; i <= 2; i++) {
      g.lineBetween(x + width * (i - 0.34) / 5, y + 26, x + width * (i + 0.34) / 5, y + 26)
    }
    g.lineStyle(5, wood).beginPath()
    for (let i = -8; i <= 8; i++) {
      const u = i / 8
      const px = x + width * u * 0.41, py = y - 12 - 17 * u * u
      if (i === -8) g.moveTo(px, py)
      else g.lineTo(px, py)
    }
    g.strokePath()
    for (const side of [-1, 1]) {
      const post = x + side * width * 0.41
      g.fillStyle(wood).fillRoundedRect(post - 6, y - 31, 12, 55, 5)
      g.fillStyle(0xf9c778).fillCircle(post, y - 31, 8)
    }
    g.fillStyle(wood).fillRoundedRect(x - width / 2, y - 9, width, 26, 6)
    g.fillStyle(0xd78f50).fillRoundedRect(x - width / 2, y - 9, width, 14, 6)
    for (let i = 1; i < 7; i++) g.fillStyle(wood).fillRect(x - width / 2 + width * i / 7, y - 9, 3, 15)
  }

  private leaf(box: Group, x: number, y: number, size: number) {
    const g = this.pen(box).setPosition(x, y).setScale(size / 100).setAngle(-20)
    g.fillStyle(0x297047).fillEllipse(0, 0, 100, 59)
    g.fillStyle(0x76b83a).fillEllipse(0, -5, 94, 50)
    g.lineStyle(6, 0xeaf598).lineBetween(-50, 2, 40, 2)
    for (const i of [-22, 2]) g.lineBetween(i, 2, i + 14, -17).lineBetween(i, 2, i + 14, 17)
  }

  private friend(f: Friend, x: number, y: number, scale: number, hidden: boolean, selected: boolean, active: boolean) {
    const card = this.group(x, y, scale)
    const g = this.paper(card, 292, 208, hidden ? 0x357770 : cream, selected ? gold : white)
    if (hidden) {
      g.lineStyle(4, cream, 0.6).strokeRoundedRect(-131, -89, 262, 178, 23)
      g.fillStyle(cream, 0.8).fillCircle(-24, -20, 12).fillCircle(0, -32, 12).fillCircle(24, -20, 12).fillEllipse(0, 12, 53, 41)
      return
    }
    if (active) this.spots.push({ id: f, x, y, w: 292 * scale, h: 208 * scale })
    if (selected) g.lineStyle(6, wood).strokeRoundedRect(-137, -95, 274, 190, 25)
    if (!has(f, 'bridge')) this.picture(card, -8, 64, 'mat', 226).setDisplaySize(230, 56)
    const height = f === 'F' ? 86 : f === 'D' ? 119 : 130
    const face = this.picture(card, -47, 60, animals[f], height).setOrigin(0.5, 1)
    const head = 60 - face.displayHeight + (f === 'A' ? 5 : 0)
    if (has(f, 'leaf')) this.leaf(card, -65, head, 75)
    else this.picture(card, -69, head - 2, 'lotus', 64)
    this.picture(card, 72, -5, has(f, 'bell') ? 'bell' : 'carrot', 113).setAngle(10)
    if (has(f, 'bridge')) this.bridge(card, -4, 66, 230)
  }

  private question(q: Question, x: number, y: number, scale: number, yes: boolean | undefined, tried: boolean, enabled: boolean, latest: boolean) {
    const box = this.group(x, y, scale)
    if (enabled) this.spots.push({ id: q, x, y, w: 216 * scale, h: 158 * scale })
    this.paper(box, 216, 158, yes === undefined ? cream : white, latest ? gold : white)
    if (q === 'bridge') this.bridge(box, -22, -13, 128)
    else if (q === 'leaf') this.leaf(box, -22, -25, 115)
    else this.picture(box, -22, -23, q, 96)
    const g = this.pen(box)
    if (yes === false) g.lineStyle(11, coral).lineBetween(-78, 17, 28, -57)
    const badge = yes === false ? coral : ink
    g.fillStyle(badge).fillCircle(70, -40, 31)
    if (yes === undefined) this.label(box, 70, -41, '?', 42, 56, '#fffdf4')
    else if (yes) g.lineStyle(9, white).lineBetween(53, -39, 66, -26).lineBetween(66, -26, 87, -54)
    else g.lineStyle(9, white).lineBetween(54, -40, 86, -40)
    this.label(box, 0, 48, labels[q], 40, 180)
    if (tried && yes === undefined) {
      g.fillStyle(gold).fillRoundedRect(-109, -84, 97, 34, 13)
      this.label(box, -60, -67, 'Đã thử', 26, 89)
    }
    if (!enabled) box.setAlpha(0.56)
  }

  private guide(state: State, free: boolean, answer?: boolean) {
    const step = phase(state)
    const end = free || state.done
    const y = this.tall ? end ? 412 : 132 : end ? 304 : 127
    const scale = this.tall ? 1.43 : 1
    const box = this.group(600, y, scale)
    this.paper(box, 468, 166, cream, white)
    const nova = this.picture(box, -162, -4, 'nova', 156)
    if (!this.still && answer !== undefined) {
      this.scene.tweens.add({ targets: nova, ...(answer ? { y: 9 } : { angle: -13 }), duration: 140, yoyo: true, repeat: 1 })
    }
    const count = LEVELS[state.level - 1]!.limit - state.clues.length
    this.label(box, 64, -33, free ? 'Đang hỏi về' : state.done ? 'Bạn bí mật' : 'Còn ' + count + ' câu', 39, 294)
    this.label(box, 64, 30, end ? names[state.secret] : messages[step], 40, 304)
    if (end) return
    if (state.clues.length) {
      const x = this.tall ? 1080 : 752
      const top = this.tall ? 126 : 270
      const back = this.group(x, top, this.tall ? 1.42 : 1)
      const w = this.tall ? 136 : 180
      const g = this.paper(back, w, 80, step === 'stuck' ? gold : cream, white)
      g.lineStyle(8, ink).beginPath().moveTo(-35, 19).lineTo(-27, 19).arc(-27, 2, 17, Math.PI / 2, -Math.PI / 2, true).lineTo(-59, -15).strokePath()
      g.lineBetween(-59, -15, -45, -28).lineBetween(-59, -15, -45, 0)
      this.label(back, 24, 0, 'Lùi', 38, 75)
      this.spots.push({ id: 'undo', x, y: top, w: w * back.scaleX, h: 90 * back.scaleY })
    }
  }

  draw(state: State, free: boolean, tall: boolean, answer?: boolean) {
    this.layer.removeAll(true)
    this.spots = []
    this.tall = tall
    const h = tall ? 1500 : 720
    const bg = this.scene.add.image(600, h / 2, 'valley')
    bg.setScale(Math.max(1200 / bg.width, h / bg.height))
    this.layer.add(bg)
    const step = phase(state)
    const end = state.done || free
    this.guide(state, free, answer)
    const order = state.done ? [state.secret] : state.order
    const rows = order.length / 2
    order.forEach((f, i) => {
      const left = i % 2 === 0
      const x = state.done ? 600 : tall ? left ? 291 : 909 : left ? 167 : 1033
      const row = Math.floor(i / 2) - (rows - 1) / 2
      const y = state.done ? tall ? 920 : 555 : tall ? 752 + row * 322 : 356 + row * (rows === 2 ? 301 : 231)
      const scale = state.done ? tall ? 2.8 : 1.32 : tall ? rows === 3 ? 1.41 : rows === 2 ? 1.44 : 1.78 : 1
      this.friend(f, x, y, scale, state.hidden.includes(f), end ? f === state.secret : step === 'pick', free || step === 'hide' || step === 'pick')
    })
    if (state.done) return
    const questions = free ? LEVELS[3]!.questions : LEVELS[state.level - 1]!.questions
    const n = questions.length
    questions.forEach((q, i) => {
      const single = tall || n <= 2 || free
      const cols = single ? n : 2
      const scale = tall ? 1.22 : free ? 0.87 : 1
      const x = 600 + (i % cols - (cols - 1) / 2) * (tall ? 290 : free ? 237 : 250)
      const y = tall ? 1370 : free ? 563 : single ? 512 : i < 2 ? 418 : 605
      const clue = state.clues.find(c => c.question === q)
      this.question(q, x, y, scale, clue?.yes, state.tried.includes(q), free || !!clue || step === 'ask', state.clues.at(-1)?.question === q)
    })
  }
}

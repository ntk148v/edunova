import type { SessionPort } from '../../runtime/contract'
import { Adventure, gold, paper, teal } from '../adventure'
import { check, pick, solution, start, text, undo, WORDS, type State, type Word } from './rules'

class Words extends Adventure {
  private state!: State
  private page = 0
  private errors = 0
  private wrong = false
  private sample?: Word

  constructor(port: SessionPort) {
    super(port, 'words', 'spell', 'literacy')
  }

  protected reset() {
    this.state = start(this.level || 1, this.round)
    this.errors = 0
    this.wrong = false
    this.sample = undefined
  }

  protected status() {
    if (!this.level) return 'Chơi tự do. ' + (this.sample ? WORDS[this.sample] : 'Chạm tranh để nghe')
    const s = this.state
    return `Tranh. ${s.words.map((w) => WORDS[w]).join(', ')}. Khay. ${s.tray.join(', ')}. Đã ghép. ${text(s) || 'trống'}`
  }

  private picture(w: Word, x: number, y: number, size: number) {
    const frame = w === 'house' ? 'cottage' : w
    this.plate(x, y, size * 1.27, size, paper, this.sample === w ? gold : 0xfffefa)
    this.art(frame, x, y, size * 0.88)
    const g = this.pen()
      .setPosition(x + size * 0.48, y - size * 0.33)
      .setScale(size / 205)
    g.fillStyle(teal).fillCircle(0, 0, 28)
    g.fillStyle(paper).fillRect(-17, -6, 9, 13).fillTriangle(-12, 0, -3, -14, -3, 14)
    g.lineStyle(4, paper).beginPath().arc(0, 0, 12, -0.86, 0.86).strokePath()
    this.zone(w, x, y, size * 1.27, size)
  }

  protected draw() {
    if (!this.level) {
      const group = (Object.keys(WORDS) as Word[]).slice(this.page * 4, this.page * 4 + 4)
      group.forEach((w, i) => {
        const x = this.tall ? 315 + (i % 2) * 570 : 600 + (i - (group.length - 1) / 2) * 286
        const y = this.tall ? 525 + Math.floor(i / 2) * 434 : 350
        this.picture(w, x, y, this.tall ? 356 : 203)
        this.label(x, y + (this.tall ? 207 : 145), WORDS[w], this.tall ? 78 : 62, 244).setStroke('#fff6df', 13)
      })
      this.button('nextWords', 600, this.tall ? 1330 : 622, 'Đổi tranh', this.tall ? 464 : 324)
      return
    }
    const s = this.state,
      answer = solution(s),
      pair = s.words.length > 1
    const gap = pair ? 46 : 0
    const dx = Math.min(this.tall ? 188 : 147, (1090 - gap) / answer.length)
    const left = 600 - ((answer.length - 1) * dx + gap) / 2
    const boundary = WORDS[s.words[0]!].length
    const slot = (i: number) => left + i * dx + (i >= boundary ? gap : 0)
    s.words.forEach((w, i) => {
      const offset = i === 0 ? 0 : boundary
      const x = (slot(offset) + slot(offset + WORDS[w].length - 1)) / 2
      this.picture(w, x, this.tall ? 252 : 124, this.tall ? 397 : 207)
    })
    const letters = s.picked.map((i) => (i === null ? undefined : s.tray[i]))
    for (let i = 0; i < answer.length; i++) {
      const x = slot(i),
        y = this.tall ? 604 : 306
      const hint = !letters[i] && (this.level === 1 || this.hinted)
      const mismatch = this.wrong && this.hinted && letters[i] !== answer[i]
      this.plate(
        x,
        y,
        dx - 14,
        this.tall ? 179 : 114,
        this.done ? 0xe2f7b7 : paper,
        mismatch ? 0xb4472e : 0xffffff,
      )
      if (letters[i] || hint)
        this.label(x, y - 6, letters[i] ?? answer[i]!, this.tall ? 128 : 88, dx - 26, hint ? '#a78861' : '#164947')
      else
        this.pen()
          .fillStyle(0xd5b479)
          .fillRoundedRect(x - dx / 4, y + 29, dx / 2, 8, 4)
      if (letters[i]) this.zone('slot' + i, x, y, dx - 10, this.tall ? 179 : 114)
    }
    if (this.done) return
    const cols = this.tall ? Math.min(4, s.tray.length) : s.tray.length
    const spacing = this.tall ? 264 : Math.min(194, 1130 / cols)
    s.tray.forEach((letter, i) => {
      const row = Math.floor(i / cols)
      const n = Math.min(cols, s.tray.length - row * cols)
      const x = 600 + ((i % cols) - (n - 1) / 2) * spacing
      const y = this.tall ? 860 + row * 213 : 463
      const w = this.tall ? 216 : 128,
        h = this.tall ? 187 : 127
      const used = s.picked.includes(i)
      this.plate(x, y, w, h, used ? 0xe9d7ae : gold, used ? 0xb39264 : 0xfff9e3)
      this.label(x, y - 6, letter, this.tall ? 138 : 93, w - 18, used ? '#6b5d43' : '#164947')
      if (used)
        this.pen()
          .fillStyle(0x78512c)
          .fillRoundedRect(x - w * 0.27, y + h * 0.34, w * 0.54, 6, 3)
      this.zone('letter' + i, x, y, w, h)
    })
    const y = this.tall ? 1335 : 625
    this.button('undo', this.tall ? 283 : 376, y, 'Lùi', this.tall ? 340 : 232, !!s.picked.length)
    this.button('check', this.tall ? 854 : 810, y, 'Kiểm tra', this.tall ? 446 : 307)
  }

  protected select(id: string) {
    if (id === 'nextWords') {
      this.page = (this.page + 1) % Math.ceil(Object.keys(WORDS).length / 4)
      this.sample = undefined
      return this.show('free')
    }
    if (Object.hasOwn(WORDS, id)) {
      this.sample = id as Word
      return this.show('name_' + id)
    }
    if (id === 'check') {
      const result = check(this.state)
      if (result === 'win') return this.finish()
      this.wrong = result === 'wrong'
      if (this.wrong && ++this.errors >= 2) this.hinted = true
      return this.show(result)
    }
    const s = this.state
    if (id === 'undo') this.state = undo(s)
    else if (id.startsWith('slot')) this.state = pick(s, s.picked[Number(id.slice(4))]!)
    else this.state = pick(s, Number(id.slice(6)))
    if (s === this.state) return
    this.wrong = false
    this.port.effect?.('pop')
    this.show(String(this.level), false)
  }
}

export const createWords = (port: SessionPort) => new Words(port)

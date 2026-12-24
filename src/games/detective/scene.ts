import Phaser from 'phaser'
import type { Action, Controls, SessionPort } from '../../runtime/contract'
import { asset } from '../../runtime/registry'
import { preloadArt, prepareArt } from '../art'
import { Board, labels, names, type Target } from './board'
import { ask, choose, has, LEVELS, phase, start, undo, type Friend, type Question, type State } from './rules'

const answerId = (q: Question, yes: boolean) => q + (yes ? 'Yes' : 'No')

class Detective extends Phaser.Scene implements Controls {
  readonly requireDwellExit = true
  private board!: Board
  private portrait = matchMedia('(max-aspect-ratio: 9/10)')
  private free = true
  private state: State = { level: 1, order: ['A', 'F'], secret: 'A', hidden: [], tried: [], clues: [], done: false }
  private interrupted = false
  private hinted = false
  private mistakes = new Map<string, number>()
  private prompt = 'free'
  private revision = 0

  constructor(private port: SessionPort) { super('detective') }

  preload() {
    preloadArt(this)
    this.load.image('lotus', asset('art/frog/lotus.webp'))
  }

  create() {
    if (!prepareArt(this) || !this.textures.exists('lotus')) {
      this.port.onError?.()
      return
    }
    this.board = new Board(this)
    const resize = () => {
      this.scale.resize(1200, this.portrait.matches ? 1500 : 720)
      this.draw()
    }
    this.portrait.addEventListener('change', resize)
    // Phaser destroys a mounted game directly on exit, without a scene restart.
    const detach = () => this.portrait.removeEventListener('change', resize)
    this.events.once(Phaser.Scenes.Events.DESTROY, detach)
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, detach)
    resize()
    this.port.onReady?.(this)
    this.publish()
    this.port.cue?.('detective.free')
  }

  isHolding() { return false }
  preview() {}
  hitTest(x: number, y: number) { return this.board.hit(x, y) }

  private draw(answer?: boolean) {
    this.board.draw(this.state, this.free, this.portrait.matches, answer)
  }

  private publish() {
    const s = this.state
    const faces = s.order.map(f => s.hidden.includes(f) ? 'úp' : names[f]).join(', ')
    const clues = s.clues.map(c => labels[c.question] + (c.yes ? ' có' : ' không')).join(', ')
    const count = LEVELS[s.level - 1]!.limit - s.clues.length
    const status = this.free ? 'Chơi tự do. Đang hỏi về ' + names[s.secret]
      : s.done ? 'Tìm thấy ' + names[s.secret] : 'Còn ' + count + ' câu. Các hình theo hàng ngang. ' + faces
    this.port.onState?.({
      task: this.free ? 'free' : 'deduce', skill: 'deduction',
      ...!this.free && { level: s.level },
      prompt: 'detective.' + this.prompt, status: clues ? status + '. Manh mối. ' + clues : status,
      hinted: this.hinted, interrupted: this.interrupted, done: s.done,
    })
  }

  private show(prompt: string, answer?: boolean, question?: Question) {
    const revision = ++this.revision
    this.prompt = prompt
    this.draw(answer)
    this.publish()
    if (question && answer !== undefined) {
      // New actions cancel the old narration, including the reply after a question.
      this.port.cue?.('detective.' + question, () => {
        if (this.revision !== revision) return
        this.port.cue?.('detective.' + answerId(question, answer), () => {
          if (this.revision !== revision || this.free) return
          this.port.cue?.('detective.' + (phase(this.state) === 'hide' ? 'hide' : prompt))
        })
      })
    } else this.port.cue?.('detective.' + prompt)
  }

  next(level = 1) {
    if (!this.free && !this.state.done) return
    const previous = !this.free && level === this.state.level ? this.state.secret : undefined
    this.state = start(level, previous)
    this.free = this.interrupted = this.hinted = false
    this.mistakes.clear()
    this.show('ask')
  }

  dispatch(action: Action) {
    if (this.state.done) return
    if (action.kind === 'pause') {
      this.revision++
      this.interrupted = true
      this.publish()
    }
    if (action.kind !== 'select') return
    const id = action.target
    if (id === 'undo' || Object.hasOwn(labels, id) || Object.hasOwn(names, id)) this.select(id as Target)
  }

  private feedback(cue: string) {
    // Two different last questions can strand the child at the same fork.
    const path = this.state.clues.map(c => c.question)
    const stuck = phase(this.state) === 'stuck'
    const key = stuck ? 'stuck:' + path.slice(0, -1).join('/') : path.join('/') + ':' + this.state.hidden.length
    const count = (this.mistakes.get(key) ?? 0) + 1
    this.mistakes.set(key, count)
    if (count < 2) return cue
    this.hinted = true
    if (stuck && path.length > 1) {
      const parent = undo(this.state)
      if (parent.order.length - parent.hidden.length > 2) return 'earlier'
    }
    return 'hint'
  }

  private select(id: Target) {
    const s = this.state
    if (id === 'undo') {
      if (!this.free && s.clues.length) {
        this.state = undo(s)
        this.show(this.prompt === 'earlier' && this.state.clues.length ? 'earlier' : 'ask')
      }
      return
    }
    if (Object.hasOwn(labels, id)) return this.question(id as Question)
    const f = id as Friend
    if (this.free) {
      if (!s.order.includes(f)) return
      this.state = { ...s, secret: f, clues: [] }
      return this.show('free')
    }
    const next = choose(s, f)
    if (next === s) {
      if (phase(s) === 'hide' && s.order.includes(f) && !s.hidden.includes(f)) this.show(this.feedback('wrong'))
      return
    }
    this.state = next
    this.port.effect?.(next.done ? 'bell' : 'pop')
    switch (phase(next)) {
      case 'done': return this.show('success')
      case 'pick': return this.show('pick')
      case 'stuck': return this.show(this.feedback('stuck'))
      case 'ask': return this.show('more')
      case 'hide': {
        const last = next.clues.at(-1)!
        this.prompt = answerId(last.question, last.yes)
        this.draw()
        this.publish()
      }
    }
  }

  private question(q: Question) {
    const s = this.state
    const previous = s.clues.find(c => c.question === q)
    if (previous && !this.free) {
      this.revision++
      this.port.cue?.('detective.' + answerId(q, previous.yes))
      return
    }
    const yes = has(s.secret, q)
    const next = this.free ? { ...s, clues: [{ question: q, yes }] } : ask(s, q)
    if (s === next) return
    this.state = next
    const cue = this.free || phase(next) === 'hide' ? answerId(q, yes) : this.feedback(phase(next) === 'stuck' ? 'back' : 'same')
    this.show(cue, yes, q)
  }
}

export const createDetective = (port: SessionPort) => new Detective(port)

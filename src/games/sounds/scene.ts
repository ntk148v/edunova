import type Phaser from 'phaser'
import { foundCue, meetCue, whereCue, type Animal, type Habitat } from '../../content/habitats'
import { sceneY, waitForQuiet, type TinyPort, type TinySceneFactory } from '../../runtime/tiny'
import { inside, TinyStage, type Figure, type Spot } from '../tiny/stage'
import { createAsker } from './ask'
import { pickFriends } from './friends'

/** Three or four friends. Wide: one centred row. Tall (1500 high): a 2 × 2 grid, or two above one for three. */
const wide = (xs: number[]): Spot[] => xs.map(x => ({ x, y: 450, w: 280, h: 360 }))
const tall = (points: number[][]): Spot[] => points.map(([x, y]) => ({ x: x!, y: y!, w: 460, h: 460 }))
const WIDE = { 3: wide([300, 600, 900]), 4: wide([180, 460, 740, 1020]) }
const TALL = { 3: tall([[330, 520], [870, 520], [600, 1060]]), 4: tall([[330, 520], [870, 520], [330, 1060], [870, 1060]]) }

/** `turn` changes on every cancel, so a late start signal from an older line does nothing. */
type Friend = { animal: Animal; figure: Figure; turn: number; timer?: Phaser.Time.TimerEvent }

class Sounds extends TinyStage {
  protected readonly intro = 'tiny.sounds_intro'
  private friends: Friend[] = []
  private asker = createAsker({ random: Math.random })
  private quietSince = 0
  private swaying: Figure | null = null

  constructor(port: TinyPort, habitat: Habitat) {
    super(port, habitat, 'sounds')
  }

  protected build() {
    this.friends = pickFriends(this.habitat.animals, Math.random).map((animal, index) => ({
      animal, figure: this.figure(animal, 270, index), turn: 0,
    }))
    this.quietSince = this.time.now
    this.time.addEvent({ delay: 250, loop: true, callback: () => this.tick() })
  }

  private spots() {
    const count = this.friends.length <= 3 ? 3 : 4
    return (this.tall ? TALL : WIDE)[count]
  }

  protected layout() {
    this.stopSway()
    this.friends.forEach((friend, index) => {
      const spot = this.spots()[index]!
      this.stopAct(friend)
      this.place(friend.figure, spot.x, spot.y)
    })
  }

  hitTest(x: number, y: number) {
    const py = sceneY(y, this.tall)
    const index = this.spots().findIndex(spot => inside(spot, x, py))
    const friend = this.friends[index]
    return friend ? 'animal-' + friend.animal.id : null
  }

  tap(target: string) {
    const friend = this.friends.find(f => 'animal-' + f.animal.id === target)
    if (!friend) return
    const now = this.time.now
    this.quietSince = now
    this.port.tap()
    // A tap during a voice says nothing new, so the friend's own move stays with its sound.
    if (!this.port.speaking()) this.stopAct(friend)
    if (this.asker.tapped(friend.animal.id, now) === 'found') {
      this.stopSway()
      this.hop(friend.figure, 100)
      this.speak(friend, 'found')
    } else {
      if (this.swaying === friend.figure) this.stopSway()
      this.hop(friend.figure)
      this.speak(friend, 'meet')
    }
  }

  /** Say the line; an animal with an action moves when its sound inside the line begins. */
  private speak(friend: Friend, kind: 'meet' | 'found') {
    const { animal, figure } = friend
    const act = this.still ? undefined : animal.act
    const turn = friend.turn
    this.say(kind === 'meet' ? meetCue(animal) : foundCue(animal), act && (() => {
      if (friend.turn !== turn) return
      friend.timer = this.time.delayedCall(act.at[kind], () => this.act(figure, act.kind, animal.id))
    }))
  }

  /** Drop a waiting action. A running one ends at home, or stops when place() or settle() resets the figure. */
  private stopAct(friend: Friend) {
    friend.turn++
    friend.timer?.remove()
    friend.timer = undefined
  }

  /** Ask now and then, sway the asked friend after a while, let an unanswered question go. */
  private tick() {
    const now = this.time.now
    if (this.port.speaking()) this.quietSince = now
    const before = this.asker.current()
    this.asker.expire(now)
    if (before && !this.asker.current()) this.stopSway()
    if (this.asker.due(now, this.quietSince)) {
      const id = this.asker.ask(now, this.friends.map(f => f.animal.id))
      const animal = this.friends.find(f => f.animal.id === id)!.animal
      this.keep(waitForQuiet(() => this.port.speaking(), () => {
        if (this.asker.current() === id) this.port.cue(whereCue(animal))
      }))
    }
    const asked = this.friends.find(f => f.animal.id === this.asker.current())
    if (asked && !this.swaying && !this.still && this.asker.wiggle(now)) this.sway(asked.figure)
  }

  private sway(figure: Figure) {
    this.swaying = figure
    this.tweens.add({ targets: figure, angle: { from: -4, to: 4 }, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' })
  }

  private stopSway() {
    const figure = this.swaying
    this.swaying = null
    if (!figure) return
    this.settle(figure)
  }
}

export const createSounds: TinySceneFactory = (port, habitat) => new Sounds(port, habitat)

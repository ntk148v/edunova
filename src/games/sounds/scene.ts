import { meetCue, whereCue, type Animal, type Habitat } from '../../content/habitats'
import { sceneY, waitForQuiet, type TinyPort, type TinySceneFactory } from '../../runtime/tiny'
import { inside, TinyStage, type Figure, type Spot } from '../tiny/stage'
import { createAsker } from './ask'

/** Up to four friends. Wide: one row. Tall (1500 high): a 2 × 2 grid. */
const WIDE: Spot[] = [180, 460, 740, 1020].map(x => ({ x, y: 450, w: 260, h: 340 }))
const TALL: Spot[] = [[330, 520], [870, 520], [330, 1060], [870, 1060]].map(([x, y]) => ({ x: x!, y: y!, w: 460, h: 460 }))

class Sounds extends TinyStage {
  protected readonly intro = 'tiny.sounds_intro'
  private friends: { animal: Animal; figure: Figure }[] = []
  private asker = createAsker({ random: Math.random })
  private quietSince = 0
  private swaying: Figure | null = null

  constructor(port: TinyPort, habitat: Habitat) {
    super(port, habitat, 'sounds')
  }

  protected build() {
    this.friends = this.habitat.animals.slice(0, 4).map((animal, index) => ({
      animal, figure: this.figure(animal, 230, index),
    }))
    this.quietSince = this.time.now
    this.time.addEvent({ delay: 250, loop: true, callback: () => this.tick() })
  }

  private spots() {
    return this.tall ? TALL : WIDE
  }

  protected layout() {
    this.stopSway()
    this.friends.forEach(({ figure }, index) => {
      const spot = this.spots()[index]!
      this.place(figure, spot.x, spot.y)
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
    if (this.asker.tapped(friend.animal.id, now) === 'found') {
      this.stopSway()
      this.hop(friend.figure, 100)
      this.say('tiny.found', () => this.port.cue(meetCue(friend.animal)))
    } else {
      if (this.swaying === friend.figure) this.stopSway()
      this.hop(friend.figure)
      this.say(meetCue(friend.animal))
    }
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
    this.tweens.killTweensOf(figure)
    figure.setAngle(0).setY(figure.getData('y') as number).setScale(1)
  }
}

export const createSounds: TinySceneFactory = (port, habitat) => new Sounds(port, habitat)

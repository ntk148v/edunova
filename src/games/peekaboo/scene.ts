import type Phaser from 'phaser'
import { meetCue, type Animal, type Habitat, type Hide } from '../../content/habitats'
import { sceneY, waitForQuiet, type TinyPort, type TinySceneFactory } from '../../runtime/tiny'
import { inside, TinyStage, type Figure, type Spot } from '../tiny/stage'
import { nextAnimal } from './turn'

/** Three hides. Wide: one row. Tall (1500 high): two above, one below, so each friend has room to rise. */
const WIDE: Spot[] = [240, 600, 960].map(x => ({ x, y: 450, w: 300, h: 360 }))
const TALL: Spot[] = [[330, 560], [870, 560], [600, 1100]].map(([x, y]) => ({ x: x!, y: y!, w: 520, h: 480 }))
/** An animal stays this long after the last tap, whether or not its voice played. */
const SHOWN = 6000
const RISE = 150

type Slot = {
  hide: Hide
  cover: Figure
  animal: Animal | null
  friend: Figure | null
  timer?: Phaser.Time.TimerEvent
  wait?: () => void
}

class Peekaboo extends TinyStage {
  protected readonly intro = 'tiny.peekaboo_intro'
  private slots: Slot[] = []
  private turn = 0

  constructor(port: TinyPort, habitat: Habitat) {
    super(port, habitat, 'peekaboo')
  }

  protected build() {
    this.slots = this.habitat.hides.map((hide, index) => ({
      hide, cover: this.figure(hide, 290, index).setDepth(2), animal: null, friend: null,
    }))
  }

  private spots() {
    return this.tall ? TALL : WIDE
  }

  protected layout() {
    this.slots.forEach((slot, index) => {
      const spot = this.spots()[index]!
      this.place(slot.cover, spot.x, spot.y + 40)
      if (slot.friend) this.place(slot.friend, spot.x, spot.y + 40 - RISE * this.zoom)
    })
  }

  hitTest(x: number, y: number) {
    const py = sceneY(y, this.tall)
    const index = this.spots().findIndex(spot => inside(spot, x, py))
    const slot = this.slots[index]
    if (!slot) return null
    return slot.animal ? 'animal-' + slot.animal.id : 'hide-' + slot.hide.id
  }

  tap(target: string) {
    const slot = this.slots.find(s => target === 'hide-' + s.hide.id || (s.animal && target === 'animal-' + s.animal.id))
    if (!slot) return
    this.port.tap()
    if (!slot.animal) this.open(slot)
    else {
      this.hop(slot.friend!)
      this.say(meetCue(slot.animal))
    }
    this.stay(slot)
  }

  private open(slot: Slot) {
    const animals = this.habitat.animals
    const out = this.slots.flatMap(s => (s.animal ? [s.animal.id] : []))
    const next = nextAnimal(animals.map(a => a.id), this.turn, out)
    this.turn = next.turn
    const animal = animals.find(a => a.id === next.id)!
    const spot = this.spots()[this.slots.indexOf(slot)]!
    const friend = this.figure(animal, 250, this.turn).setDepth(1)
    slot.animal = animal
    slot.friend = friend
    this.rustle(slot.cover)
    this.place(friend, spot.x, spot.y + 40 - RISE * this.zoom)
    if (!this.still) {
      friend.setY(spot.y + 40).setScale(0.6 * this.zoom)
      this.tweens.add({ targets: friend, y: spot.y + 40 - RISE * this.zoom, scale: this.zoom, duration: 320, ease: 'Back.easeOut' })
    }
    this.say('tiny.peek', () => this.port.cue(meetCue(animal)))
  }

  /** Restart the stay timer. When it ends, let a playing voice finish (at most 3 s), then hide. */
  private stay(slot: Slot) {
    slot.timer?.remove()
    slot.wait?.()
    slot.timer = this.time.delayedCall(SHOWN, () => {
      slot.wait = waitForQuiet(() => this.port.speaking(), () => this.close(slot), 3000)
      this.keep(slot.wait)
    })
  }

  private close(slot: Slot) {
    const friend = slot.friend
    slot.animal = null
    slot.friend = null
    if (!friend) return
    this.tweens.killTweensOf(friend)
    if (this.still) return void friend.destroy()
    this.tweens.add({ targets: friend, y: slot.cover.y, scale: 0.6 * this.zoom, duration: 260, ease: 'Sine.easeIn',
      onComplete: () => friend.destroy() })
  }
}

export const createPeekaboo: TinySceneFactory = (port, habitat) => new Peekaboo(port, habitat)

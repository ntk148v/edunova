/** A crop in a habitat sheet: x, y, width, height in sheet pixels. */
export type Region = [x: number, y: number, w: number, h: number]

export interface Animal {
  id: string
  name: string
  frame?: Region
}

export interface Hide {
  id: string
  name: string
  frame?: Region
}

export interface Habitat {
  id: string
  title: string
  backdrop?: string
  sheet?: string
  animals: Animal[]
  hides: [Hide, Hide, Hide]
}

export const meetCue = (animal: Animal) => `tiny.${animal.id}_meet`
export const whereCue = (animal: Animal) => `tiny.${animal.id}_where`

/** Released habitats. Add one with its art, frames and voice lines; the scenes need no change. */
export const habitats: Habitat[] = [
  {
    id: 'farm',
    title: 'Nông trại',
    animals: [
      { id: 'chicken', name: 'gà' },
      { id: 'duck', name: 'vịt' },
      { id: 'cow', name: 'bò' },
      { id: 'pig', name: 'lợn' },
    ],
    hides: [
      { id: 'straw', name: 'đống rơm' },
      { id: 'barn', name: 'cửa chuồng' },
      { id: 'bush', name: 'bụi cây' },
    ],
  },
]

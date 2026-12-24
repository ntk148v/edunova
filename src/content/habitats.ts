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
    backdrop: 'art/tiny/farm.webp',
    sheet: 'art/tiny/farm-sheet.webp',
    animals: [
      { id: 'chicken', name: 'gà', frame: [53, 50, 279, 400] },
      { id: 'duck', name: 'vịt', frame: [460, 69, 232, 381] },
      { id: 'cow', name: 'bò', frame: [793, 110, 334, 340] },
      { id: 'pig', name: 'lợn', frame: [1190, 84, 309, 366] },
    ],
    hides: [
      { id: 'straw', name: 'đống rơm', frame: [16, 565, 481, 406] },
      { id: 'barn', name: 'cửa chuồng', frame: [525, 561, 487, 415] },
      { id: 'bush', name: 'bụi cây', frame: [1039, 578, 483, 380] },
    ],
  },
]

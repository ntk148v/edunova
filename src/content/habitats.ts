/** The small effect when a friend appears: straw stalks fall, bubbles rise, fluff drifts, leaves fall. */
export type Bits = 'straw' | 'bubbles' | 'fluff' | 'leaves'

/** A crop in a habitat sheet: x, y, width, height in sheet pixels. */
export type Region = [x: number, y: number, w: number, h: number]

export interface Animal {
  id: string
  name: string
  frame?: Region
  /**
   * A short action timed to the animal sound inside its line ("Chạm bạn kêu" only).
   * `at` is where the sound starts in the meet and found wav, in ms, from the mixing script.
   */
  act?: Act
}

export type Act = { kind: 'sidestep' | 'nudge' | 'glide'; at: { meet: number; found: number } }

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
  /** The small effect when a friend appears. */
  bits: Bits
  animals: Animal[]
  hides: [Hide, Hide, Hide]
}

export const meetCue = (animal: Animal) => `tiny.${animal.id}_meet`
export const whereCue = (animal: Animal) => `tiny.${animal.id}_where`
export const peekCue = (animal: Animal) => `tiny.${animal.id}_peek`
export const foundCue = (animal: Animal) => `tiny.${animal.id}_found`

/** Released habitats. Add one with its art, frames and voice lines; the scenes need no change. */
export const habitats: Habitat[] = [
  {
    id: 'farm',
    title: 'Nông trại',
    backdrop: 'art/tiny/farm.webp',
    sheet: 'art/tiny/farm-sheet.webp',
    bits: 'straw',
    animals: [
      { id: 'chicken', name: 'gà', frame: [53, 50, 279, 400] },
      { id: 'duck', name: 'vịt', frame: [460, 69, 232, 381] },
      { id: 'cow', name: 'bò', frame: [793, 110, 334, 340] },
      { id: 'pig', name: 'lợn', frame: [1190, 84, 309, 366] },
      { id: 'buffalo', name: 'trâu', frame: [76, 1096, 361, 369] },
      { id: 'horse', name: 'ngựa', frame: [619, 1086, 298, 388] },
      { id: 'goat', name: 'dê', frame: [1124, 1098, 313, 363] },
    ],
    hides: [
      { id: 'straw', name: 'đống rơm', frame: [16, 565, 481, 406] },
      { id: 'barn', name: 'cửa chuồng', frame: [525, 561, 487, 415] },
      { id: 'bush', name: 'bụi cây', frame: [1039, 578, 483, 380] },
    ],
  },
  {
    id: 'sea',
    title: 'Đại dương',
    backdrop: 'art/tiny/sea.webp',
    sheet: 'art/tiny/sea-sheet.webp',
    bits: 'bubbles',
    animals: [
      { id: 'fish', name: 'cá', frame: [32, 109, 320, 294], act: { kind: 'glide', at: { meet: 699, found: 1447 } } },
      { id: 'shark', name: 'cá mập', frame: [416, 127, 320, 258] },
      { id: 'crab', name: 'cua', frame: [800, 136, 320, 240], act: { kind: 'sidestep', at: { meet: 1138, found: 1886 } } },
      { id: 'turtle', name: 'rùa', frame: [1184, 138, 320, 236], act: { kind: 'nudge', at: { meet: 1647, found: 2395 } } },
    ],
    hides: [
      { id: 'seaweed', name: 'rong biển', frame: [32, 574, 448, 388] },
      { id: 'shell', name: 'vỏ sò', frame: [544, 583, 448, 371] },
      { id: 'rock', name: 'tảng đá', frame: [1056, 593, 448, 351] },
    ],
  },
  {
    id: 'home',
    title: 'Nhà mình',
    backdrop: 'art/tiny/home.webp',
    sheet: 'art/tiny/home-sheet.webp',
    bits: 'fluff',
    animals: [
      { id: 'dog', name: 'chó', frame: [119, 101, 273, 310] },
      { id: 'cat', name: 'mèo', frame: [642, 101, 252, 310] },
      { id: 'rabbit', name: 'thỏ', frame: [1186, 101, 187, 310] },
      { id: 'bird', name: 'chim', frame: [139, 1135, 233, 290] },
    ],
    hides: [
      { id: 'pillow', name: 'gối', frame: [32, 566, 448, 404] },
      { id: 'blanket', name: 'chăn', frame: [544, 572, 448, 393] },
      { id: 'box', name: 'hộp', frame: [1056, 593, 448, 350] },
    ],
  },
  {
    id: 'forest',
    title: 'Rừng xanh',
    backdrop: 'art/tiny/forest.webp',
    sheet: 'art/tiny/forest-sheet.webp',
    bits: 'leaves',
    animals: [
      { id: 'elephant', name: 'voi', frame: [16, 85, 351, 342] },
      { id: 'monkey', name: 'khỉ', frame: [414, 71, 324, 370] },
      { id: 'tiger', name: 'hổ', frame: [826, 77, 268, 358] },
      { id: 'bear', name: 'gấu', frame: [1205, 77, 278, 358] },
    ],
    hides: [
      { id: 'log', name: 'khúc gỗ', frame: [15, 592, 482, 351] },
      { id: 'leaves', name: 'tán lá', frame: [526, 591, 484, 353] },
      { id: 'stump', name: 'gốc cây', frame: [1039, 594, 483, 347] },
    ],
  },
]

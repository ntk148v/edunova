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

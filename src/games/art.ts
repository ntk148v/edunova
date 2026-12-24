import type Phaser from 'phaser'
import { asset } from '../runtime/registry'

type Region = [x: number, y: number, width: number, height: number]

const valley = 'art/common/valley.png'
const sheet = 'art/picnic/sheet.png'
const playthings = 'art/common/playthings.webp'

/** Every picture a shared picture-book scene may need, with an optional backdrop instead of the valley. */
export function artAssets(backdrop = valley) {
  return [backdrop, sheet, playthings]
}

export const sceneAssets = artAssets()

const toyFrames: Record<string, Region> = {
  bong: [42, 14, 358, 430], honey: [446, 14, 359, 430], ash: [856, 14, 369, 430],
  nova: [58, 454, 338, 416], carrot: [490, 476, 298, 362], bell: [878, 473, 304, 368],
  plate: [12, 949, 396, 223], basket: [436, 928, 374, 253], mat: [821, 964, 433, 205],
}
const playthingFrames: Record<string, Region> = {
  buffalo: [63, 63, 414, 411], frog: [635, 31, 261, 450], chick: [1086, 26, 369, 461],
  cottage: [25, 549, 483, 431], duck: [582, 563, 363, 414], jar: [1127, 535, 261, 445],
}

/** The two atlases with their full size and frames, for pages that crop the same art without Phaser. */
export const atlases = {
  toys: { src: sheet, width: 1254, height: 1254, frames: toyFrames },
  playthings: { src: playthings, width: 1536, height: 1024, frames: playthingFrames },
  /** The toddler farm sheet, for the 1–3 map. Frames match src/content/habitats.ts. */
  farm: {
    src: 'art/tiny/farm-sheet.webp', width: 1536, height: 1536,
    frames: { chicken: [53, 50, 279, 400], duck: [460, 69, 232, 381], pig: [1190, 84, 309, 366], straw: [16, 565, 481, 406] } as Record<string, Region>,
  },
  sea: {
    src: 'art/tiny/sea-sheet.webp', width: 1536, height: 1024,
    frames: { fish: [32, 109, 320, 294], turtle: [1184, 138, 320, 236], seaweed: [32, 574, 448, 388] } as Record<string, Region>,
  },
  home: {
    src: 'art/tiny/home-sheet.webp', width: 1536, height: 1536,
    frames: { dog: [119, 101, 273, 310], cat: [642, 101, 252, 310], pillow: [32, 566, 448, 404] } as Record<string, Region>,
  },
  forest: {
    src: 'art/tiny/forest-sheet.webp', width: 1536, height: 1024,
    frames: { elephant: [16, 85, 351, 342], monkey: [414, 71, 324, 370], leaves: [526, 591, 484, 353] } as Record<string, Region>,
  },
}

/**
 * Picnic only needs the valley and the toy sheet; it skips the playthings atlas.
 * A backdrop path replaces the valley picture but keeps the 'valley' key.
 */
export type ArtOptions = { playthings?: boolean; backdrop?: string }

export function preloadArt(scene: Phaser.Scene, { playthings: extra = true, backdrop = valley }: ArtOptions = {}) {
  scene.load.image('valley', asset(backdrop))
  scene.load.image('toys', asset(sheet))
  if (extra) scene.load.image('playthings', asset(playthings))
}

/** Registers every frame. Adds no images. Returns false when a picture failed to load. */
export function prepareArt(scene: Phaser.Scene, { playthings: extra = true }: ArtOptions = {}) {
  const atlases: [string, Record<string, Region>][] = [['toys', toyFrames]]
  if (extra) atlases.push(['playthings', playthingFrames])
  if (!scene.textures.exists('valley') || atlases.some(([key]) => !scene.textures.exists(key))) return false
  for (const [key, frames] of atlases) {
    const texture = scene.textures.get(key)
    for (const [name, region] of Object.entries(frames)) {
      if (!texture.has(name)) texture.add(name, 0, ...region)
    }
  }
  return true
}

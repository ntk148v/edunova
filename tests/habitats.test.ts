import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { foundCue, habitats, meetCue, peekCue, whereCue } from '../src/content/habitats'
import { cues } from '../src/content/vi'
import { atlases } from '../src/games/art'
import { reach } from '../src/games/tiny/moves'

const toddler = Object.keys(cues).filter(id => id.startsWith('tiny.'))

/** Samples of a canonical mono 16-bit wav (data after the 44-byte header). */
function pcm(id: string): number[] {
  const wav = readFileSync(resolve('public', cues[id]!.file))
  return Array.from({ length: (wav.length - 44) >> 1 }, (_, i) => wav.readInt16LE(44 + 2 * i))
}

/** RMS of each 10 ms window (220 samples at 22050 Hz). */
function windows(samples: number[]): number[] {
  const out: number[] = []
  for (let start = 0; start + 220 <= samples.length; start += 220) {
    let energy = 0
    for (let i = start; i < start + 220; i++) energy += samples[i]! ** 2
    out.push(Math.sqrt(energy / 220))
  }
  return out
}

describe('habitats', () => {
  it('starts with the farm and its seven animals behind three hides', () => {
    const farm = habitats.find(h => h.id === 'farm')!
    expect(farm.title).toBe('Nông trại')
    expect(farm.animals.map(a => a.id)).toEqual(['chicken', 'duck', 'cow', 'pig', 'buffalo', 'horse', 'goat'])
    expect(farm.hides.map(h => h.id)).toEqual(['straw', 'barn', 'bush'])
  })
  it('adds the sea and home habitats with gentle animals and their own hides', () => {
    expect(habitats.map(h => h.id)).toEqual(['farm', 'sea', 'home', 'forest'])
    const sea = habitats.find(h => h.id === 'sea')!
    expect(sea.title).toBe('Đại dương')
    expect(sea.animals.map(a => a.id)).toEqual(['fish', 'shark', 'crab', 'turtle'])
    expect(sea.hides.map(h => h.id)).toEqual(['seaweed', 'shell', 'rock'])
    const home = habitats.find(h => h.id === 'home')!
    expect(home.title).toBe('Nhà mình')
    expect(home.animals.map(a => a.id)).toEqual(['dog', 'cat', 'rabbit', 'bird'])
    expect(home.hides.map(h => h.id)).toEqual(['pillow', 'blanket', 'box'])
    expect(cues['tiny.shark_meet']!.text).toBe('Cá mập, bơi nhanh nhanh!')
    expect(cues['tiny.shark_where']!.text).toBe('Cá mập đâu?')
    expect(cues['tiny.cat_meet']!.text).toBe('Con mèo, meo meo!')
  })
  it('adds the forest with gentle wild animals, and the new friends speak their own lines', () => {
    const forest = habitats.find(h => h.id === 'forest')!
    expect(forest.title).toBe('Rừng xanh')
    expect(forest.bits).toBe('leaves')
    expect(forest.animals.map(a => [a.id, a.name])).toEqual([['elephant', 'voi'], ['monkey', 'khỉ'], ['tiger', 'hổ'], ['bear', 'gấu']])
    expect(forest.hides.map(h => [h.id, h.name])).toEqual([['log', 'khúc gỗ'], ['leaves', 'tán lá'], ['stump', 'gốc cây']])
    expect(Object.fromEntries(['buffalo', 'horse', 'goat', 'bird', 'elephant', 'monkey', 'tiger', 'bear'].map(id => [id, cues[`tiny.${id}_meet`]!.text]))).toEqual({
      buffalo: 'Con trâu, nghé ọ!', horse: 'Con ngựa, hí hí!', goat: 'Con dê, be be!', bird: 'Con chim, chíp chíp!',
      elephant: 'Con voi, vòi dài dài!', monkey: 'Con khỉ, khẹc khẹc!', tiger: 'Con hổ, gừ gừ!', bear: 'Con gấu, lắc lư!',
    })
    expect(cues['tiny.buffalo_where']!.text).toBe('Con trâu đâu?')
  })
  it('keeps every frame inside its sheet', () => {
    for (const h of habitats) {
      const atlas = atlases[h.id as keyof typeof atlases]
      for (const item of [...h.animals, ...h.hides]) {
        const [x, y, w, hgt] = item.frame!
        expect(x >= 0 && y >= 0 && x + w <= atlas.width && y + hgt <= atlas.height, `${h.id}/${item.id}`).toBe(true)
      }
    }
  })
  it('declares each sheet at the size of the real WebP file', () => {
    for (const h of habitats) {
      const atlas = atlases[h.id as keyof typeof atlases]
      const webp = readFileSync(resolve('public', h.sheet!))
      // Sheets with transparency use the extended header: canvas width - 1 and height - 1, 24-bit little-endian.
      expect(webp.toString('ascii', 12, 16), h.id).toBe('VP8X')
      expect([webp.readUIntLE(24, 3) + 1, webp.readUIntLE(27, 3) + 1], h.id).toEqual([atlas.width, atlas.height])
    }
  })
  it('gives every animal meet, where, peek and found cues with their own wav', () => {
    for (const animal of habitats.flatMap(h => h.animals)) {
      for (const id of [meetCue(animal), whereCue(animal), peekCue(animal), foundCue(animal)]) {
        expect(cues[id], id).toBeDefined()
        expect(existsSync(resolve('public', cues[id]!.file)), id).toBe(true)
      }
    }
    expect(cues['tiny.chicken_meet']!.text).toBe('Con gà, ò ó o!')
    expect(cues['tiny.pig_where']!.text).toBe('Con lợn đâu?')
    expect(cues['tiny.chicken_peek']!.text).toBe('Ú òa! Con gà, ò ó o!')
    expect(cues['tiny.chicken_found']!.text).toBe('Đây rồi! Con gà, ò ó o!')
    expect(cues['tiny.chicken_peek']!.visualHint).toBe('Đồ che rung lên, một bạn thú nhảy ra.')
    expect(cues['tiny.chicken_found']!.visualHint).toBe('Bạn thú được hỏi nhảy cao.')
    // The reveal and the found line now carry the name and the sound in one file.
    expect(cues['tiny.peek']).toBeUndefined()
    expect(cues['tiny.found']).toBeUndefined()
  })
  it('reads each short toddler line in one breath, with no long silence inside', () => {
    const short = habitats.flatMap(h => h.animals).flatMap(a => [meetCue(a), whereCue(a), peekCue(a), foundCue(a)])
    for (const id of short) {
      const samples = pcm(id)
      // Mark 10 ms windows with sound, then find the longest gap between them.
      const speech = windows(samples).flatMap((rms, frame) => rms >= 500 ? [frame] : [])
      const gap = Math.max(0, ...speech.slice(1).map((frame, i) => frame - speech[i]!))
      expect(gap * 10, id).toBeLessThan(250)
    }
  })
  it('writes every toddler wav as canonical mono 16-bit 22050 Hz', () => {
    for (const id of toddler) {
      const wav = readFileSync(resolve('public', cues[id]!.file))
      expect([wav.toString('ascii', 0, 4), wav.toString('ascii', 8, 12), wav.toString('ascii', 36, 40)], id).toEqual(['RIFF', 'WAVE', 'data'])
      expect([wav.readUInt16LE(22), wav.readUInt32LE(24), wav.readUInt16LE(34)], id).toEqual([1, 22050, 16])
    }
  })
  it('keeps every toddler line at one loudness without clipping', () => {
    for (const id of toddler) {
      const samples = pcm(id)
      const loud = windows(samples).filter(rms => rms >= 500)
      const rms = Math.sqrt(loud.reduce((sum, r) => sum + r * r, 0) / loud.length)
      const db = 20 * Math.log10(rms / 32768)
      expect(db, id).toBeGreaterThanOrEqual(-17)
      expect(db, id).toBeLessThanOrEqual(-15)
      expect(Math.max(...samples.map(Math.abs)), id).toBeLessThanOrEqual(29204)
    }
  })
  it('gives an action only to the crab, the turtle and the fish', () => {
    const acting = habitats.flatMap(h => h.animals).filter(a => a.act).map(a => [a.id, a.act!.kind])
    expect(acting).toEqual([['fish', 'glide'], ['crab', 'sidestep'], ['turtle', 'nudge']])
  })
  it('matches each action onset to the moment its sound starts in the wav', () => {
    const rms = (samples: number[], from: number, to: number) => {
      const part = samples.slice(Math.round(from * 22.05), Math.round(to * 22.05))
      return Math.sqrt(part.reduce((sum, v) => sum + v * v, 0) / part.length)
    }
    for (const animal of habitats.flatMap(h => h.animals).filter(a => a.act)) {
      for (const [kind, id] of [['meet', meetCue(animal)], ['found', foundCue(animal)]] as const) {
        const at = animal.act!.at[kind]
        const samples = pcm(id)
        expect(at, id).toBeLessThan(samples.length / 22.05)
        expect(rms(samples, at - 80, at - 20) * 2, id).toBeLessThan(rms(samples, at, at + 150))
      }
    }
  })
  it('keeps toddler lines short', () => {
    for (const animal of habitats.flatMap(h => h.animals)) {
      expect(pcm(meetCue(animal)).length / 22050, meetCue(animal)).toBeLessThanOrEqual(3.0)
      for (const id of [peekCue(animal), foundCue(animal)]) expect(pcm(id).length / 22050, id).toBeLessThanOrEqual(3.5)
    }
  })
  it('keeps the map atlas frames equal to the habitat frames', () => {
    for (const h of habitats) {
      const atlas = atlases[h.id as keyof typeof atlases]
      expect(atlas.src, h.id).toBe(h.sheet)
      const items = [...h.animals, ...h.hides]
      for (const [id, frame] of Object.entries(atlas.frames)) expect(frame, `${h.id}/${id}`).toEqual(items.find(i => i.id === id)!.frame)
    }
  })
  it('ships real art for every released habitat', () => {
    for (const h of habitats) {
      expect(existsSync(resolve('public', h.backdrop!)), h.id).toBe(true)
      expect(existsSync(resolve('public', h.sheet!)), h.id).toBe(true)
      for (const item of [...h.animals, ...h.hides]) expect(item.frame, `${h.id}/${item.id}`).toHaveLength(4)
    }
  })
  it('has the shared toddler cues', () => {
    for (const id of ['peekaboo_intro', 'sounds_intro', 'peekaboo_bye', 'sounds_bye']) {
      expect(cues['tiny.' + id], id).toBeDefined()
    }
  })
})

describe('peekaboo turn', () => {
  it('never shows an animal that is already out, even with as many animals as hides', async () => {
    const { nextAnimal } = await import('../src/games/peekaboo/turn')
    const animals = ['cat', 'dog', 'rabbit']
    expect(nextAnimal(animals, 3, ['cat', 'rabbit'])).toEqual({ id: 'dog', turn: 5 })
    expect(nextAnimal(animals, 0, [])).toEqual({ id: 'cat', turn: 1 })
    expect(nextAnimal(animals, 1, ['cat'])).toEqual({ id: 'dog', turn: 2 })
  })
  it('keeps a friend that is still sinking in another hide out of the next hide', async () => {
    const { busy } = await import('../src/games/peekaboo/turn')
    const slots = [
      { animal: 'cat', leaving: null },
      { animal: null, leaving: 'dog' },
      { animal: null, leaving: 'rabbit' },
    ]
    // The third hide may bring its own rabbit straight back, but not the dog still sinking next door.
    expect(busy(slots, 2)).toEqual(['cat', 'dog'])
    expect(busy(slots, 1)).toEqual(['cat', 'rabbit'])
  })
})

describe('toddler actions', () => {
  it('no action reaches more than 10% of a slot into the next one', () => {
    // Chạm bạn kêu: wide, 270 figures in 280 slots; tall, zoom 1.4 (378 figures, moves × 1.4) in 460 slots.
    for (const [kind, dx] of Object.entries(reach)) {
      expect(135 + dx - 140, kind).toBeLessThanOrEqual(28)
      expect(1.4 * (135 + dx) - 230, kind).toBeLessThanOrEqual(46)
    }
  })
})

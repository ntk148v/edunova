import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { habitats, meetCue, whereCue } from '../src/content/habitats'
import { cues } from '../src/content/vi'
import { atlases } from '../src/games/art'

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
  it('gives every animal a meet and a where cue with its own wav', () => {
    for (const animal of habitats.flatMap(h => h.animals)) {
      for (const id of [meetCue(animal), whereCue(animal)]) {
        expect(cues[id], id).toBeDefined()
        expect(existsSync(resolve('public', cues[id]!.file)), id).toBe(true)
      }
    }
    expect(cues['tiny.chicken_meet']!.text).toBe('Con gà, ò ó o!')
    expect(cues['tiny.pig_where']!.text).toBe('Con lợn đâu?')
  })
  it('reads each short toddler line in one breath, with no long silence inside', () => {
    const short = habitats.flatMap(h => h.animals).flatMap(a => [meetCue(a), whereCue(a)]).concat('tiny.peek', 'tiny.found')
    for (const id of short) {
      const wav = readFileSync(resolve('public', cues[id]!.file))
      // Mono 16-bit PCM at 22050 Hz: mark 10 ms windows with speech, then find the longest gap between them.
      const step = 220
      const speech: number[] = []
      for (let offset = 44, frame = 0; offset + step * 2 <= wav.length; offset += step * 2, frame++) {
        let energy = 0
        for (let i = 0; i < step; i++) energy += wav.readInt16LE(offset + 2 * i) ** 2
        if (Math.sqrt(energy / step) >= 500) speech.push(frame)
      }
      const gap = Math.max(0, ...speech.slice(1).map((frame, i) => frame - speech[i]!))
      expect(gap * 10, id).toBeLessThan(250)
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
    for (const id of ['peek', 'found', 'peekaboo_intro', 'sounds_intro', 'peekaboo_bye', 'sounds_bye']) {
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

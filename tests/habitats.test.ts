import { existsSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { habitats, meetCue, whereCue } from '../src/content/habitats'
import { cues } from '../src/content/vi'

describe('habitats', () => {
  it('starts with the farm and its four animals behind three hides', () => {
    const farm = habitats.find(h => h.id === 'farm')!
    expect(farm.title).toBe('Nông trại')
    expect(farm.animals.map(a => a.id)).toEqual(['chicken', 'duck', 'cow', 'pig'])
    expect(farm.hides.map(h => h.id)).toEqual(['straw', 'barn', 'bush'])
  })
  it('gives every animal a meet and a where cue with its own wav', () => {
    for (const animal of habitats.flatMap(h => h.animals)) {
      for (const id of [meetCue(animal), whereCue(animal)]) {
        expect(cues[id], id).toBeDefined()
        expect(existsSync(resolve('public', cues[id]!.file)), id).toBe(true)
      }
    }
    expect(cues['tiny.chicken_meet']!.text).toBe('Con gà. Ò ó o!')
    expect(cues['tiny.pig_where']!.text).toBe('Con lợn đâu?')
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
})

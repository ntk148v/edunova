import { describe, expect, it } from 'vitest'
import type { Game, Scene, SceneFactory, SessionPort } from '../src/runtime/contract'
import { asset, entries } from '../src/runtime/registry'

let loads = 0

const fakeFactory: SceneFactory = (port: SessionPort): Scene => {
  void port
  return {} as Scene
}

const picnic: Game = {
  id: 'picnic',
  skills: ['fine-motor'],
  locales: ['vi'],
  assets: ['art/nova.webp'],
  inputs: ['pointer'],
  load: () => {
    loads += 1
    return Promise.resolve(fakeFactory)
  },
}

describe('registry', () => {
  it('lists only available games', () => {
    expect(entries([picnic])).toEqual(['picnic'])
    expect(entries([])).toEqual([])
  })

  it('never loads scenes when listing games', () => {
    entries([picnic])
    expect(loads).toBe(0)
  })

  it('joins asset paths onto the base url', () => {
    expect(asset('art/nova.webp', '/edunova/')).toBe('/edunova/art/nova.webp')
    expect(asset('art/nova.webp', '/')).toBe('/art/nova.webp')
  })
})

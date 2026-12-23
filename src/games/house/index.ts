import type { Game } from '../../runtime/contract'
import { sceneAssets } from '../art'

export const house: Game = {
  id: 'house',
  skills: ['shape-matching'],
  locales: ['vi'],
  assets: sceneAssets,
  inputs: ['pointer', 'touch', 'hand'],
  load: async () => (await import('./scene')).createHouse,
}

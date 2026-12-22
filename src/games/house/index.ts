import type { Game } from '../../runtime/contract'

export const house: Game = {
  id: 'house',
  skills: ['shape-matching'],
  locales: ['vi'],
  assets: ['art/common/valley.png', 'art/house/house.svg'],
  inputs: ['pointer', 'touch', 'hand'],
  load: async () => (await import('./scene')).createHouse,
}

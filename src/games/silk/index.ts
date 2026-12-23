import type { Game } from '../../runtime/contract'
import { artAssets } from '../art'

export const silk: Game = {
  id: 'silk',
  invitationOnly: true,
  skills: ['planning'],
  locales: ['vi'],
  assets: [...artAssets('art/silk/river.webp'), 'art/silk/hero.webp', 'art/silk/lantern.webp'],
  inputs: ['pointer', 'touch', 'hand'],
  load: async () => (await import('./scene')).createSilk,
}

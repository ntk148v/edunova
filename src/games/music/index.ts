import type { Game } from '../../runtime/contract'
import { sceneAssets } from '../art'

export const music: Game = {
  id: 'music',
  invitationOnly: true,
  skills: ['listening'],
  locales: ['vi'],
  assets: sceneAssets,
  inputs: ['pointer', 'touch', 'hand'],
  load: async () => (await import('./scene')).createMusic,
}

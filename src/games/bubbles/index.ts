import type { Game } from '../../runtime/contract'
import { sceneAssets } from '../art'

export const bubbles: Game = {
  id: 'bubbles',
  skills: ['counting'],
  locales: ['vi'],
  assets: sceneAssets,
  inputs: ['pointer', 'touch', 'hand'],
  load: async () => (await import('./scene')).createBubbles,
}

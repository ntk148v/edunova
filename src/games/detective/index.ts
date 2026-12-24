import type { Game } from '../../runtime/contract'
import { sceneAssets } from '../art'

export const detective: Game = {
  id: 'detective',
  title: 'Thám tử Nova',
  invitationOnly: true,
  skills: ['deduction'],
  locales: ['vi'],
  assets: [...sceneAssets, 'art/frog/lotus.webp'],
  inputs: ['pointer', 'touch', 'hand'],
  load: async () => (await import('./scene')).createDetective,
}

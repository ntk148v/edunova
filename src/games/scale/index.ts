import type { Game } from '../../runtime/contract'
import { artAssets } from '../art'

export const scale: Game = {
  id: 'scale',
  title: 'Cân bằng cà rốt',
  invitationOnly: true,
  skills: ['arithmetic'],
  locales: ['vi'],
  assets: artAssets(),
  inputs: ['pointer', 'touch', 'hand'],
  load: async () => (await import('./scene')).createScale,
}

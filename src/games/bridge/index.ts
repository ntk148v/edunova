import type { Game } from '../../runtime/contract'
import { artAssets } from '../art'

export const bridge: Game = {
  id: 'bridge',
  invitationOnly: true,
  skills: ['patterns'],
  locales: ['vi'],
  assets: artAssets('art/bridge/stream.webp'),
  inputs: ['pointer', 'touch', 'hand'],
  load: async () => (await import('./scene')).createBridge,
}

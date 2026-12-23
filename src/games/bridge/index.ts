import type { Game } from '../../runtime/contract'

export const bridge: Game = {
  id: 'bridge',
  invitationOnly: true,
  skills: ['patterns'],
  locales: ['vi'],
  assets: ['art/common/valley.png'],
  inputs: ['pointer', 'touch', 'hand'],
  load: async () => (await import('./scene')).createBridge,
}

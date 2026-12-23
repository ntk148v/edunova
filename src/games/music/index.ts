import type { Game } from '../../runtime/contract'

export const music: Game = {
  id: 'music',
  invitationOnly: true,
  skills: ['listening'],
  locales: ['vi'],
  assets: ['art/common/valley.png'],
  inputs: ['pointer', 'touch', 'hand'],
  load: async () => (await import('./scene')).createMusic,
}

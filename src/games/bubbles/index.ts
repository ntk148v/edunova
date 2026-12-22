import type { Game } from '../../runtime/contract'

export const bubbles: Game = {
  id: 'bubbles',
  skills: ['counting'],
  locales: ['vi'],
  assets: ['art/common/valley.png', 'art/picnic/sheet.png'],
  inputs: ['pointer', 'touch', 'hand'],
  load: async () => (await import('./scene')).createBubbles,
}

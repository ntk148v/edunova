import type { Game } from '../../runtime/contract'

export const picnic: Game = {
  id: 'picnic',
  skills: ['one-to-one', 'equal-sharing'],
  locales: ['vi'],
  assets: ['art/common/valley.png', 'art/picnic/sheet.png'],
  inputs: ['pointer', 'touch', 'hand'],
  load: async () => (await import('./scene')).createPicnic,
}

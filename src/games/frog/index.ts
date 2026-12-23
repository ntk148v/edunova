import type { Game } from '../../runtime/contract'
export const pondArt = {
  pond: 'art/frog/pond.webp', leaf: 'art/frog/leaf.webp',
  frog: 'art/frog/frog.webp', lotus: 'art/frog/lotus.webp',
}

export const frog: Game = {
  title: 'Ếch con tìm đường',
  id: 'frog',
  invitationOnly: true,
  skills: ['sequencing'],
  locales: ['vi'],
  assets: Object.values(pondArt),
  inputs: ['pointer', 'touch', 'hand'],
  load: async () => (await import('./scene')).createFrog,
}

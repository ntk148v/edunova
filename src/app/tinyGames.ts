import type { TinyGame } from '../runtime/tiny'

export const peekabooGame: TinyGame = {
  id: 'peekaboo',
  title: 'Ú òa',
  tip: {
    title: 'Ú òa cùng con',
    text: 'Ba mẹ chuẩn bị một chiếc khăn. Sau khi bạn thú ú òa, ba mẹ trùm khăn lên mặt rồi ú òa với bé.',
  },
  bye: 'tiny.peekaboo_bye',
  load: async () => (await import('../games/peekaboo/scene')).createPeekaboo,
}

export const soundsGame: TinyGame = {
  id: 'sounds',
  title: 'Chạm bạn kêu',
  tip: {
    title: 'Kêu theo các bạn',
    text: 'Ba mẹ nói theo tiếng kêu, rồi chờ bé bắt chước. Hỏi bé: Con gà đâu?',
  },
  bye: 'tiny.sounds_bye',
  load: async () => (await import('../games/sounds/scene')).createSounds,
}

export const tinyGames = [peekabooGame, soundsGame]

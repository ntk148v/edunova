import type { Result } from '../runtime/contract'

/** A stop on the toy map: the game and its one challenge task. */
export interface Stop {
  id: string
  task: string
}

export interface Journey {
  /** Stop ids that earned a star, in map order, each once. */
  stars: string[]
  /** The night-sky bonus opens with the first star. */
  bonus: boolean
}

/**
 * One star per toy for its challenge, finished alone or after a hint. Free play,
 * interrupted rounds and other games never count, and repeats never add a star.
 */
export function journey(results: readonly Result[], stops: readonly Stop[]): Journey {
  const stars = stops
    .filter(stop => results.some(item =>
      item.game === stop.id && item.task === stop.task && item.outcome !== 'incomplete'))
    .map(stop => stop.id)
  return { stars, bonus: stars.length > 0 }
}

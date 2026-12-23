import type { Result } from '../runtime/contract'

/** A stop on the toy map: the game and its challenge task, or any of several tasks. */
export interface Stop {
  id: string
  task: string | readonly string[]
}

export interface Journey {
  /** Stop ids that earned a star, in map order, each once. */
  stars: string[]
  /** The night-sky bonus opens with the first star. */
  bonus: boolean
}

/**
 * One star per stop for its challenge, finished alone or after a hint. Free play,
 * interrupted rounds and other games never count, and repeats never add a star.
 */
export function journey(results: readonly Result[], stops: readonly Stop[]): Journey {
  const stars = stops
    .filter(stop => results.some(item => item.game === stop.id && item.outcome !== 'incomplete'
      && (typeof stop.task === 'string' ? item.task === stop.task : stop.task.includes(item.task))))
    .map(stop => stop.id)
  return { stars, bonus: stars.length > 0 }
}

/** An abandoned replay never replaces a finished result for the same task, so its star stays. */
export function shouldRecord(previous: Result | null, next: Result): boolean {
  return next.outcome !== 'incomplete' || previous === null || previous.outcome === 'incomplete'
}

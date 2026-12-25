import type { Scene } from 'phaser'
import type { Habitat } from '../content/habitats'
import type { TinyTargets } from '../input/touches'

export type { TinyTargets }

/**
 * The toddler games' own port. Free play only: no rounds, no results, no camera.
 * The 12 older games keep the contract in `contract.ts`.
 */
export interface TinyPort {
  /**
   * Speak a cue. `ended` runs once when it ends, or at once if it cannot play.
   * `started` runs once when it really starts, or at once if it cannot play.
   */
  cue(id: string, ended?: () => void, started?: () => void): void
  /** A voice is playing now. A tap while it plays shows and sounds, but does not speak. */
  speaking(): boolean
  /** A short soft sound for every tap. Never cuts a voice. */
  tap(): void
  /** The scene has loaded. Touch is attached to these targets. */
  ready(targets: TinyTargets): void
  onError(): void
}

export type TinySceneFactory = (port: TinyPort, habitat: Habitat) => Scene

export interface TinyGame {
  id: 'peekaboo' | 'sounds'
  title: string
  tip: { title: string; text: string }
  /** Cue id of the invitation to play away from the screen. */
  bye: string
  load(): Promise<TinySceneFactory>
}

/**
 * Call `done` once, as soon as nothing speaks, or after `limit` ms when a voice hangs.
 * Returns a cancel function.
 */
export function waitForQuiet(speaking: () => boolean, done: () => void, limit = 4000): () => void {
  if (!speaking()) {
    done()
    return () => {}
  }
  const started = Date.now()
  const timer = setInterval(() => {
    if (!speaking() || Date.now() - started >= limit) {
      clearInterval(timer)
      done()
    }
  }, 100)
  return () => clearInterval(timer)
}

/** Touch arrives in the 1200 × 720 app frame. A tall scene is 1500 high. */
export function sceneY(y: number, tall: boolean): number {
  return tall ? (y * 1500) / 720 : y
}

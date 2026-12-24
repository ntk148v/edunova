/** Five minutes of wall time per toddler session. A family choice, not a safety threshold. */
export const SESSION_MS = 5 * 60_000

export interface SessionClock {
  start(): void
  started(): boolean
  expired(): boolean
  remaining(): number
}

/** Starts once, on the first Bắt đầu, and stays expired until the page reloads. Memory only. */
export function createSessionClock(now: () => number = () => Date.now(), limit = SESSION_MS): SessionClock {
  let startedAt: number | null = null
  const remaining = () => (startedAt === null ? limit : Math.max(0, startedAt + limit - now()))
  return {
    start() { startedAt ??= now() },
    started: () => startedAt !== null,
    expired: () => remaining() === 0,
    remaining,
  }
}

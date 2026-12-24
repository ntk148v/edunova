import { expect, it } from 'vitest'
import { createSessionClock, SESSION_MS } from '../src/app/tinyClock'

it('runs five minutes of wall time from the first start and stays expired', () => {
  let t = 1000
  const clock = createSessionClock(() => t)
  expect(SESSION_MS).toBe(300_000)
  expect(clock.started()).toBe(false)
  expect(clock.expired()).toBe(false)
  clock.start(); t += 299_999
  expect(clock.expired()).toBe(false)
  clock.start()
  t += 1
  expect(clock.expired()).toBe(true)
  expect(clock.remaining()).toBe(0)
})

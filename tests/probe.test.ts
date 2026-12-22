import { expect, it } from 'vitest'
import { HOLD_MS } from '../src/input/dwell'
import { createProbe } from '../src/vision/probe'

it('summarizes timings and keeps the hold separate from processing', () => {
  const probe = createProbe()
  expect(probe.summary()).toMatchObject({ frames: 0, detect: null, latency: null, interval: null })
  for (let i = 1; i <= 100; i++) {
    probe.record({ detectMs: i, latencyMs: i * 2, intervalMs: i === 1 ? null : 33, captured: true })
  }
  const summary = probe.summary()
  expect(summary.frames).toBe(100)
  expect(summary.detect).toEqual({ p50: 50, p95: 95, max: 100 })
  expect(summary.latency).toEqual({ p50: 100, p95: 190, max: 200 })
  expect(summary.interval).toEqual({ p50: 33, p95: 33, max: 33 })
  expect(summary.holdMs).toBe(HOLD_MS)
  expect(summary.captured).toBe(true)
})

it('keeps only a bounded window of numbers', () => {
  const probe = createProbe(10)
  for (let i = 1; i <= 25; i++) probe.record({ detectMs: i, latencyMs: null, intervalMs: null, captured: false })
  const summary = probe.summary()
  expect(summary.frames).toBe(25)
  expect(summary.detect).toEqual({ p50: 20, p95: 25, max: 25 })
  expect(summary.latency).toBeNull()
  expect(summary.captured).toBe(false)
})

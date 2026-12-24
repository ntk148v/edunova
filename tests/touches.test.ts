import { describe, expect, it } from 'vitest'
import { createTouchRouter } from '../src/input/touches'

function setup() {
  let t = 0
  const taps: string[] = []
  const route = createTouchRouter({
    hitTest: (x) => (x < 600 ? 'left' : x < 1200 ? 'right' : null),
    tap: (id) => taps.push(id),
  }, () => t)
  return { route, taps, at: (ms: number) => { t = ms } }
}

describe('touch router', () => {
  it('taps at once on press and ignores repeats on the same target within 600 ms', () => {
    const { route, taps, at } = setup()
    route(100, 100); at(10); route(120, 90); at(599); route(100, 100)
    expect(taps).toEqual(['left'])
    at(600); route(100, 100)
    expect(taps).toEqual(['left', 'left'])
  })
  it('lets a second finger on another target tap without cancelling the first', () => {
    const { route, taps } = setup()
    route(100, 100); route(900, 100)
    expect(taps).toEqual(['left', 'right'])
  })
  it('does nothing outside every target', () => {
    const { route, taps } = setup()
    route(1300, 100)
    expect(taps).toEqual([])
  })
})

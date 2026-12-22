import { expect, it } from 'vitest'
import { toScene } from '../src/input/pointer'

it('maps viewport points using the visible canvas and preserves out-of-bounds releases', () => {
  const rect = { left: 10, top: 20, width: 600, height: 360 } as DOMRect
  expect(toScene(310, 200, rect)).toEqual([600, 360])
  expect(toScene(-5, 380, rect)).toEqual([-30, 720])
})

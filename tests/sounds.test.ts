import { describe, expect, it } from 'vitest'
import { createAsker } from '../src/games/sounds/ask'

const make = () => createAsker({ random: () => 0 })

describe('asker', () => {
  it('asks only after four taps and four quiet seconds', () => {
    const a = make()
    for (const at of [0, 100, 200]) a.tapped('chicken', at)
    expect(a.due(5000, 200)).toBe(false)
    a.tapped('duck', 300)
    expect(a.due(4299, 300)).toBe(false)
    expect(a.due(4300, 300)).toBe(true)
  })
  it('finds the asked animal and treats any other tap as plain', () => {
    const a = make()
    const asked = a.ask(0, ['chicken', 'duck'])
    const other = asked === 'chicken' ? 'duck' : 'chicken'
    expect(a.tapped(other, 100)).toBe('plain')
    expect(a.current()).toBe(asked)
    expect(a.tapped(asked, 200)).toBe('found')
    expect(a.current()).toBeNull()
  })
  it('wiggles after six seconds and gives up after fifteen', () => {
    const a = make()
    a.ask(0, ['cow'])
    expect(a.wiggle(5999)).toBe(false)
    expect(a.wiggle(6000)).toBe(true)
    a.expire(14999); expect(a.current()).toBe('cow')
    a.expire(15000); expect(a.current()).toBeNull()
  })
  it('does not ask the same animal twice in a row when another is shown', () => {
    const a = make()
    const first = a.ask(0, ['cow', 'pig'])
    a.expire(15000)
    expect(a.ask(20000, ['cow', 'pig'])).not.toBe(first)
  })
  it('waits for four new taps after a question before asking again', () => {
    const a = make()
    for (const at of [0, 1, 2, 3]) a.tapped('cow', at)
    a.ask(5000, ['cow'])
    expect(a.due(9000, 3)).toBe(false)
    a.expire(20000)
    expect(a.due(30000, 3)).toBe(false)
  })
})

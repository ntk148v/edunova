import { describe, expect, it } from 'vitest'
import { clampLevel, LEVELS, MAX, onPad, run, type Dir } from '../src/games/frog/rules'

const parse = (s: string) => [...s].map(c => ({ U: 'up', D: 'down', L: 'left', R: 'right' })[c] as Dir)
const answers = ['RR', 'RRUU', 'URRDR', 'RURDR', 'RUDRDUR', 'UURRDUR']

describe('frog rules', () => {
  it('has a solution within the limit for every level', () => {
    LEVELS.forEach((level, i) => {
      const program = parse(answers[i]!)
      expect(program.length).toBeLessThanOrEqual(MAX)
      expect(run(level, program).end).toBe('home')
      for (const c of [level.start, level.home, ...level.flies]) expect(onPad(level, c)).toBe(true)
    })
  })

  it('splashes in a gap or off the pond', () => {
    expect(run(LEVELS[2]!, parse('RR'))).toMatchObject({ end: 'water', steps: [{ water: true }] })
    expect(run(LEVELS[0]!, parse('L')).end).toBe('water')
  })

  it('needs every firefly before home counts', () => {
    expect(run(LEVELS[3]!, parse('RRR')).end).toBe('short')
  })

  it('opens level 6 with a broken program that can also be rewritten', () => {
    const level = LEVELS[5]!
    expect(run(level, level.program).end).toBe('water')
    expect(run(level, parse('UURDRUR')).end).toBe('home')
  })

  it('clamps the level', () => {
    expect([clampLevel(0), clampLevel(9), clampLevel(3)]).toEqual([1, 6, 3])
  })
})

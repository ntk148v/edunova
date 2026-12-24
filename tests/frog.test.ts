import { describe, expect, it } from 'vitest'
import { clampLevel, LEVELS, MAX, onPad, run, SINK, type Dir } from '../src/games/frog/rules'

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

describe('Lá chìm', () => {
  it('has exactly one winning path within the eight slots', () => {
    const wins: string[] = []
    function visit(code: string) {
      const { end } = run(SINK, parse(code))
      if (end === 'home') wins.push(code)
      if (end === 'short' && code.length < MAX) {
        for (const dir of 'UDLR') visit(code + dir)
      }
    }
    visit('')
    expect(wins).toEqual(['RRULURR'])
  })

  it('sinks the start too, keeps the catch and starts each run with a fresh pond', () => {
    expect(run(SINK, parse('RLU'))).toMatchObject({ end: 'sunk', steps: [{}, { water: true, got: [] }] })
    expect(run(SINK, parse('RRUD')).steps.at(-1)).toMatchObject({ water: true, got: [1] })
    expect(run(SINK, parse('UU')).end).toBe('water')
    const early = run(SINK, parse('RUURRL'))
    expect(early.end).toBe('short')
    expect(early.steps).toHaveLength(5)
    expect(run(SINK, parse('RRULURR')).end).toBe('home')
    expect(run(LEVELS[4]!, parse('RUDRDUR')).end).toBe('home')
  })
})

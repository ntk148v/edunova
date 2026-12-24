import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Welcome } from '../src/app/Welcome'

function renderWelcome(muted: boolean, pilot = false, age?: 'tiny' | 'young' | 'older') {
  const noop = () => {}
  return renderToStaticMarkup(createElement(Welcome, {
    muted,
    age,
    onSound: noop,
    onPlay: noop,
    pilot,
    onParents: noop,
    onHint: noop,
  }))
}

const labelsOf = (html: string) => (html.match(/<button\b.*?<\/button>/gs) ?? [])
  .map(button => button.replace(/<[^>]+>/g, ''))

describe('Welcome', () => {
  it('offers one Chơi ngay to the map, no separate toy box, no camera launch and accessible character shortcuts', () => {
    const html = renderWelcome(false)
    const buttons = html.match(/<button\b.*?<\/button>/gs) ?? []
    const labels = labelsOf(html)
    expect(labels.filter(label => label === 'Chơi ngay')).toHaveLength(1)
    expect(labels).not.toContain('Hộp đồ chơi')
    expect(html).toMatch(/<h1[^>]*><span>Chơi cùng<\/span> <span>Bông<\/span>/)
    expect(html).not.toMatch(/camera/i)
    expect(buttons.find(button => button.includes('data-hand="bong"'))).toMatch(/aria-label="[^"]*Bông/)
    expect(buttons.find(button => button.includes('data-hand="nova"'))).toMatch(/aria-label="[^"]*Nova/)
  })

  it('keeps the pilot heading and a single Chơi ngay', () => {
    const html = renderWelcome(false, true)
    expect(labelsOf(html)).toContain('Chơi ngay')
    expect(labelsOf(html)).not.toContain('Hộp đồ chơi')
    expect(html).toMatch(/<h1[^>]*><span>Bữa tiệc<\/span> <span>thỏ con<\/span>/)
  })

  it('announces the action available for the current sound setting', () => {
    expect(renderWelcome(true)).toContain('aria-label="Bật âm thanh"')
    expect(renderWelcome(false)).toContain('aria-label="Tắt âm thanh"')
  })

  it('offers three age groups with 3–5 pressed by default', () => {
    const html = renderWelcome(false)
    expect(labelsOf(html).filter(l => l.endsWith('tuổi'))).toEqual(['1–3 tuổi', '3–5 tuổi', '6–8 tuổi'])
    expect(html).toMatch(/aria-pressed="true"[^>]*>3–5 tuổi/)
  })

  it('greets the toddler group with its own heading and no camera', () => {
    const html = renderWelcome(false, false, 'tiny')
    expect(html).toMatch(/aria-pressed="true"[^>]*>1–3 tuổi/)
    expect(html).toMatch(/<h1[^>]*><span>Bé chơi<\/span> <span>cùng ba mẹ<\/span>/)
    expect(html).not.toMatch(/camera/i)
  })
})

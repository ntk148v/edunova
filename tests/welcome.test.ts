import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Welcome } from '../src/app/Welcome'

function renderWelcome(muted: boolean, pilot = false) {
  const noop = () => {}
  return renderToStaticMarkup(createElement(Welcome, {
    muted,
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
})

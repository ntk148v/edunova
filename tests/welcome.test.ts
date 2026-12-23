import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Welcome } from '../src/app/Welcome'

function renderWelcome(muted: boolean, toys = true) {
  const noop = () => {}
  return renderToStaticMarkup(createElement(Welcome, {
    muted,
    onSound: noop,
    onPlay: noop,
    onToys: toys ? noop : undefined,
    onParents: noop,
    onHint: noop,
  }))
}

const labelsOf = (html: string) => (html.match(/<button\b.*?<\/button>/gs) ?? [])
  .map(button => button.replace(/<[^>]+>/g, ''))

describe('Welcome', () => {
  it('offers direct play then the toy box, with no camera launch and accessible character shortcuts', () => {
    const html = renderWelcome(false)
    const buttons = html.match(/<button\b.*?<\/button>/gs) ?? []
    const labels = labelsOf(html)
    expect(labels.filter(label => label === 'Hộp đồ chơi')).toHaveLength(1)
    expect(labels.indexOf('Chơi ngay')).toBeLessThan(labels.indexOf('Hộp đồ chơi'))
    expect(labels.indexOf('Chơi ngay')).toBeGreaterThanOrEqual(0)
    expect(html).not.toMatch(/camera/i)
    expect(buttons.find(button => button.includes('data-hand="bong"'))).toMatch(/aria-label="[^"]*Bông/)
    expect(buttons.find(button => button.includes('data-hand="nova"'))).toMatch(/aria-label="[^"]*Nova/)
  })

  it('keeps the pilot to the picnic without a toy box', () => {
    const labels = labelsOf(renderWelcome(false, false))
    expect(labels).toContain('Chơi ngay')
    expect(labels).not.toContain('Hộp đồ chơi')
  })

  it('announces the action available for the current sound setting', () => {
    expect(renderWelcome(true)).toContain('aria-label="Bật âm thanh"')
    expect(renderWelcome(false)).toContain('aria-label="Tắt âm thanh"')
  })
})

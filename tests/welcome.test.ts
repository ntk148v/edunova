import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Welcome } from '../src/app/Welcome'

function renderWelcome(muted: boolean) {
  const noop = () => {}
  return renderToStaticMarkup(createElement(Welcome, {
    muted,
    onSound: noop,
    onPlay: noop,
    onParents: noop,
    onCamera: noop,
    onHint: noop,
  }))
}

describe('Welcome', () => {
  it('offers camera and direct play separately, with accessible character shortcuts', () => {
    const buttons = renderWelcome(false).match(/<button\b.*?<\/button>/gs) ?? []
    const labels = buttons.map(button => button.replace(/<[^>]+>/g, ''))
    expect(labels).toContain('Chơi ngay')
    expect(labels).toContain('Chơi bằng camera')
    expect(buttons.find(button => button.includes('data-hand="bong"'))).toMatch(/aria-label="[^"]*Bông/)
    expect(buttons.find(button => button.includes('data-hand="nova"'))).toMatch(/aria-label="[^"]*Nova/)
  })

  it('announces the action available for the current sound setting', () => {
    expect(renderWelcome(true)).toContain('aria-label="Bật âm thanh"')
    expect(renderWelcome(false)).toContain('aria-label="Tắt âm thanh"')
  })
})

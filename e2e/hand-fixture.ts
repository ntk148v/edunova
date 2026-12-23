import { expect, type Page } from '@playwright/test'

export const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

// Keep video decoding, stream cleanup, hand input and the game real. Supply a
// controllable palm at the detector boundary in the Vite development server.
export async function prepare(page: Page, path = './') {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const canvas = document.createElement('canvas')
      const stream = canvas.captureStream(30)
      const track = stream.getVideoTracks()[0]!
      const tick = () => {
        document.documentElement.dataset.video = track.readyState
        if (track.readyState === 'ended') return
        canvas.getContext('2d')!.fillRect(0, 0, 100, 100)
        setTimeout(tick, 32)
      }
      tick()
      return stream
    }
  })
  await page.route('**/vision/detector.ts*', route => route.fulfill({
    contentType: 'application/javascript',
    body: 'export const createDetector = async () => ({ detect: () => window.palms ?? [], close() {} })',
  }))
  await page.goto(path)
}

export type Grab = 'dwell' | 'grip'
const modes = new WeakMap<Page, Grab>()

/** Pick how items are grabbed in the open camera dialog. */
export async function choose(page: Page, grab: Grab) {
  await page.getByRole('radio', { name: grab === 'grip' ? /^Nắm tay để cầm/ : /^Giữ yên để cầm/ }).check()
  modes.set(page, grab)
}

export async function enable(page: Page, grab: Grab) {
  await button(page, 'Chơi bằng camera').click()
  await expect(page.getByRole('dialog')).toContainText('micro')
  await expect(page.locator('html')).not.toHaveAttribute('data-video', 'live')
  await choose(page, grab)
  await button(page, 'Bật camera').click()
  await expect(button(page, 'Tắt camera')).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-video', 'live')
}

/** Place the synthetic palm over a point of an element. Grip mode maps the inner camera frame to the screen. */
export async function point(page: Page, selector: string, x = 0.5, y = 0.5, hands = 1, pose?: 'open' | 'closed' | 'uncertain') {
  const box = (await page.locator(selector).boundingBox())!
  const margin = modes.get(page) === 'grip' ? 0.1 : 0
  await page.evaluate(({ box, x, y, hands, margin, pose }) => {
    const camera = (v: number) => margin + v * (1 - 2 * margin)
    Object.assign(window, {
      palms: Array(hands).fill({
        x: 1 - camera((box.x + box.width * x) / innerWidth),
        y: camera((box.y + box.height * y) / innerHeight),
        pose,
      }),
    })
  }, { box, x, y, hands, margin, pose })
}

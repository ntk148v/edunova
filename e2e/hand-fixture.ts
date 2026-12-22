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

export async function enable(page: Page) {
  await button(page, 'Chơi bằng camera').click()
  await expect(page.getByRole('dialog')).toContainText('micro')
  await expect(page.locator('html')).not.toHaveAttribute('data-video', 'live')
  await button(page, 'Bật camera').click()
  await expect(button(page, 'Tắt camera')).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-video', 'live')
}

export async function point(page: Page, selector: string, x = 0.5, y = 0.5, hands = 1) {
  const box = (await page.locator(selector).boundingBox())!
  await page.evaluate(({ box, x, y, hands }) => {
    Object.assign(window, {
      palms: Array(hands).fill({
        x: 1 - (box.x + box.width * x) / innerWidth,
        y: (box.y + box.height * y) / innerHeight,
      }),
    })
  }, { box, x, y, hands })
}

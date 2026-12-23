import type { Pose } from '../src/input/grip'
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

export type { Pose } from '../src/input/grip'
type Spot = { x: number, y: number }

/** Open the camera consent dialog from a screen header. It offers no grab choice. */
export async function consent(page: Page) {
  await button(page, 'Bật camera').click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('micro')
  await expect(dialog.getByRole('radio')).toHaveCount(0)
  await expect(dialog).not.toContainText('Giữ yên để cầm')
  await expect(page.locator('html')).not.toHaveAttribute('data-video', 'live')
  return dialog.getByRole('button', { name: 'Bật camera' })
}

/** Start the camera from the current screen header: the map or a game. */
export async function enableHere(page: Page) {
  await (await consent(page)).click()
  await expect(button(page, 'Tắt camera')).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('data-video', 'live')
}

/** Chơi ngay opens the map of five games. Choose one there. */
export async function choose(page: Page, title: string) {
  await button(page, 'Chơi ngay').click()
  await button(page, title).click()
}

/** The home screen has no camera. Open the map and start the camera there. */
export async function enable(page: Page) {
  await expect(button(page, 'Bật camera')).toHaveCount(0)
  await button(page, 'Chơi ngay').click()
  await enableHere(page)
}

// The camera always maps its inner 80% to the screen. The picture is mirrored.
async function spot(page: Page, selector: string, x: number, y: number): Promise<Spot> {
  const box = (await page.locator(selector).boundingBox())!
  return page.evaluate(({ box, x, y }) => {
    const camera = (v: number) => 0.1 + v * 0.8
    return { x: 1 - camera((box.x + box.width * x) / innerWidth), y: camera((box.y + box.height * y) / innerHeight) }
  }, { box, x, y })
}

async function show(page: Page, palms: object[]) {
  await page.evaluate(palms => Object.assign(window, { palms }), palms)
}

/** Place the synthetic palm over a point of an element. */
export async function point(page: Page, selector: string, x = 0.5, y = 0.5, hands = 1, pose: Pose = 'open') {
  const palm = await spot(page, selector, x, y)
  await show(page, Array(hands).fill({ ...palm, pose }))
}

/** Point the index finger at a point of an element while the palm rests at another point. */
export async function aim(page: Page, selector: string, x: number, y: number, palm: Spot) {
  const tip = await spot(page, selector, x, y)
  const base = await spot(page, selector, palm.x, palm.y)
  await show(page, [{ ...base, pose: 'point', tip }])
}

import { expect, test } from '@playwright/test'

// Serve the real build, including model, wasm and local recordings. No webcam access.
test('cold load, replay and local camera inference', async ({ page, baseURL }) => {
  test.skip(!process.env.PREVIEW_BASE, 'Requires a static Vite build')
  test.setTimeout(65_000)
  const failures: string[] = []
  const urls: string[] = []
  const base = new URL(baseURL!)
  page.on('pageerror', error => failures.push(error.message))
  page.on('response', response => {
    if (response.status() >= 400) failures.push(response.url())
  })
  page.on('request', request => {
    const url = new URL(request.url())
    if (url.protocol === 'blob:' || url.protocol === 'data:') return
    urls.push(url.pathname)
    if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname) ||
        request.method() !== 'GET') failures.push(request.method() + ' ' + url)
  })

  // Only replace the source of pixels. Keep video decoding, MediaPipe and its scheduler.
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async constraints => {
      if (constraints?.audio || !constraints?.video) throw new Error('Unexpected constraints')
      const canvas = document.createElement('canvas')
      canvas.width = 320
      canvas.height = 240
      const stream = canvas.captureStream(12)
      const track = stream.getVideoTracks()[0]!
      document.documentElement.dataset.video = track.readyState
      const timer = window.setInterval(() => {
        document.documentElement.dataset.video = track.readyState
        if (track.readyState === 'ended') return clearInterval(timer)
        canvas.getContext('2d')!.fillRect(0, 0, 320, 240)
      }, 60)
      return stream
    }
  })
  await page.goto('./')
  const play = page.getByRole('button', { name: 'Chơi ngay' })
  await expect(play).toBeVisible()
  await page.reload()
  await play.click()
  await expect(page.getByRole('status')).toContainText('Giỏ còn 1 củ', { timeout: 15000 })
  await page.getByRole('button', { name: 'Thoát' }).click()
  await expect(page.getByRole('button', { name: 'Chơi bằng camera' })).toBeVisible()
  expect(urls.some(path => path.includes('/vision/'))).toBe(false)
  expect(urls.some(path => path.endsWith('/demo.wav'))).toBe(true)
  expect(urls.some(path => path.endsWith('.woff2'))).toBe(true)
  expect(failures).toEqual([])

  await page.getByRole('button', { name: 'Chơi bằng camera' }).click()
  await expect(page.locator('html')).not.toHaveAttribute('data-video', 'live')
  await page.getByRole('button', { name: 'Bật camera', exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('data-video', 'live')
  await expect.poll(() => urls.some(u => u.endsWith('.task')), { timeout: 20000 }).toBe(true)
  await expect.poll(() => urls.some(u => u.endsWith('.wasm')), { timeout: 20000 }).toBe(true)
  await expect(page.getByRole('button', { name: 'Tắt camera', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Tắt camera', exact: true }).click()
  await expect(page.locator('html')).toHaveAttribute('data-video', 'ended')
  expect(failures).toEqual([])
})

import type { Page } from '@playwright/test'

export async function monitorBuild(page: Page, baseURL: string) {
  const failures: string[] = []
  const urls: string[] = []
  const base = new URL(baseURL)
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
  return { failures, urls }
}

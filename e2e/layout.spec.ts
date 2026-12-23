import { expect, test } from '@playwright/test'

test('the full picnic, instructions and next action fit the screen even without sound', async ({ page, hasTouch }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    HTMLMediaElement.prototype.play = function () {
      if (this.src.endsWith('/picnic/demo.wav')) performance.mark('picnic.demo')
      return Promise.reject(new Error('Audio unavailable'))
    }
  })
  await page.goto('./')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  if (hasTouch) {
    await button('Phụ huynh').click()
    await page.getByRole('checkbox', { name: 'Chế độ gia đình' }).check()
    await button('Quay lại').click()
    await button('Tắt âm thanh').click()
  }
  await button('Chơi ngay').click()
  const canvas = page.locator('canvas')
  const prompt = page.getByRole('heading', { level: 1 })
  const next = button('Chơi tiếp')
  const checkLayout = async () => {
    // Last viewport has the CSS dimensions of a 1280 × 720 screen at 200% zoom.
    const sizes = [[1280, 720], [1024, 768], [768, 1024], [320, 568], [568, 320], [896, 320], [640, 360]] as const
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height })
      await expect(canvas).toBeInViewport({ ratio: 1 })
      await expect(prompt).toBeInViewport({ ratio: 1 })
      const rect = (await canvas.boundingBox())!
      expect(rect.width / rect.height).toBeCloseTo(1200 / 720, 2)
      expect(rect.width).toBeGreaterThan(Math.min(width * 0.9, height * 1.1))
      for (const control of await page.getByRole('button').all()) {
        await expect(control).toBeInViewport({ ratio: 1 })
        expect((await control.boundingBox())!.height).toBeGreaterThanOrEqual(hasTouch ? 56 : 44)
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    }
  }

  await expect(page.getByRole('status')).toContainText('Giỏ còn 1 củ', { timeout: 12000 })
  await expect(prompt).toHaveText('Con mang cà rốt đến đĩa của Bông nhé.')
  await checkLayout()
  const plays = () => page.evaluate(() => performance.getEntriesByName('picnic.demo').length)
  const before = await plays()
  await button('Nghe lại').press('Enter')
  expect(await plays()).toBe(hasTouch ? 0 : before + 1)
  const rect = (await canvas.boundingBox())!
  for (const [x, y] of [[132, 565], [600, 533], [1068, 610]] as const) {
    await canvas.click({ position: { x: x * rect.width / 1200, y: y * rect.height / 720 } })
  }
  await expect(prompt).toHaveText('Cảm ơn con! Mời các bạn cùng ăn nào!')
  await expect(next).toHaveAttribute('data-hand', 'next')
  await checkLayout()
  await next.press('Enter')
  await expect(prompt).toHaveText('Mỗi bạn một củ nhé!')
  await button('Thoát').press('Enter')
  await expect(canvas).toHaveCount(0)
})

test('home keeps Chơi ngay first, Hộp đồ chơi second and no camera control at phone and desktop sizes', async ({ page }) => {
  await page.goto('./')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  for (const [width, height] of [[320, 568], [360, 640], [480, 800], [568, 320], [600, 900], [1280, 720]] as const) {
    await page.setViewportSize({ width, height })
    await expect(page.getByRole('button', { name: /camera/i })).toHaveCount(0)
    for (const name of ['Phụ huynh', 'Tắt âm thanh', 'Chơi ngay', 'Hộp đồ chơi']) {
      await expect(button(name)).toBeInViewport({ ratio: 1 })
      expect((await button(name).boundingBox())!.height).toBeGreaterThanOrEqual(44)
    }
    // The toy box keeps its visible label.
    await expect(button('Hộp đồ chơi')).toContainText('Hộp đồ chơi')
    const [play, toys] = [(await button('Chơi ngay').boundingBox())!, (await button('Hộp đồ chơi').boundingBox())!]
    expect(toys.y).toBeGreaterThan(play.y)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  }
})

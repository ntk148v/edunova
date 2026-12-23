import { expect, test } from '@playwright/test'

test('the picnic, its levels, instructions and next action fit the screen even without sound', async ({ page, hasTouch }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    HTMLMediaElement.prototype.play = function () {
      if (this.src.endsWith('/picnic/demo.wav')) performance.mark('picnic.demo')
      return Promise.reject(new Error('Audio unavailable'))
    }
  })
  // ?pilot keeps the original forced demo and Chơi tiếp.
  await page.goto('./?pilot')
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

  // Normal play adds Chọn màn to the header in free play, and a level badge in the challenge.
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('./')
  await button('Chơi ngay').click()
  await button('Bữa tiệc thỏ con').click()
  await expect(prompt).toHaveText('Con mời Bông ăn cà rốt nhé!', { timeout: 12000 })
  await expect(button('Chọn màn')).toBeVisible()
  await checkLayout()
  await button('Thử thách').press('Enter')
  await expect(prompt).toContainText('Màn 1/6')
  await checkLayout()
})

test('home offers one Chơi ngay, Bông and no camera control at phone and desktop sizes', async ({ page }) => {
  await page.goto('./')
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  for (const [width, height] of [[320, 568], [360, 640], [480, 800], [568, 320], [600, 900], [1280, 720]] as const) {
    await page.setViewportSize({ width, height })
    await expect(page.getByRole('button', { name: /camera/i })).toHaveCount(0)
    await expect(page.getByRole('heading', { level: 1, name: 'Chơi cùng Bông' })).toBeVisible()
    for (const name of ['Phụ huynh', 'Tắt âm thanh', 'Chơi ngay']) {
      await expect(button(name)).toBeInViewport({ ratio: 1 })
      expect((await button(name).boundingBox())!.height).toBeGreaterThanOrEqual(44)
    }
    await expect(button('Chơi cùng Bông')).toBeVisible()
    await expect(button('Hộp đồ chơi')).toHaveCount(0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  }
})

// Board coordinates (1200 × 720) that each game's free play must keep tappable.
const toyTargets: [title: string, targets: [number, number][]][] = [
  // Basket carrot, plate, bell and Nova.
  ['Bữa tiệc thỏ con', [[132, 565], [600, 533], [1068, 610], [190, 165]]],
  ['Cây cầu sắc màu', Array.from({ length: 8 }, (_, j): [number, number] => [110 + 140 * j, 555])],
  ['Dàn nhạc tí hon', [[250, 410], [600, 410], [600, 260], [950, 410]]],
  // The bubble at (860, 190) floats up to y 92, so its top edge counts too.
  ['Bong bóng sắc màu', [[190, 260], [420, 180], [640, 320], [860, 190], [860, 110], [1040, 330], [330, 470]]],
  ['Ngôi nhà hình khối', [[840, 460], [120, 470], [260, 445], [400, 470], [150, 600], [310, 610], [518, 393]]],
]

test('all five games offer Chọn màn and one Thử thách size and place that leaves every target clear', async ({ page, hasTouch }) => {
  test.setTimeout(90000)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => {
    HTMLMediaElement.prototype.play = () => Promise.reject(new Error('Audio unavailable'))
  })
  const button = (name: string) => page.getByRole('button', { name, exact: true })
  const frame = page.locator('.play-frame')
  const canvas = page.locator('canvas')
  const status = page.getByRole('status')
  // Offsets and sizes as shares of the frame, since a wrapped heading changes the frame size.
  const offsets = async (name: string) => {
    const [f, b] = [(await frame.boundingBox())!, (await button(name).boundingBox())!]
    const font = await button(name).evaluate(node => parseFloat(getComputedStyle(node).fontSize))
    return {
      top: (b.y - f.y) / f.height, right: (f.x + f.width - b.x - b.width) / f.width,
      font: font / f.width, width: b.width / f.width, height: b.height / f.width,
    }
  }
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('./')
  if (hasTouch) {
    await button('Phụ huynh').click()
    await page.getByRole('checkbox', { name: 'Chế độ gia đình' }).check()
    await button('Quay lại').click()
  }

  // The picnic comes first; its invitation is the reference for the other four.
  let invitation: Awaited<ReturnType<typeof offsets>> | undefined

  for (const [title, targets] of toyTargets) {
    await page.setViewportSize({ width: 1280, height: 720 })
    await page.goto('./')
    await button('Chơi ngay').click()
    await button(title).click()
    const next = button('Thử thách')
    await expect(next).toBeVisible({ timeout: 12000 })
    await expect(status).not.toBeEmpty()
    await expect(button('Chọn màn'), title).toBeVisible()
    if (hasTouch) await expect(page.locator('main[data-family="true"]')).toHaveCount(1)
    const here = await offsets('Thử thách')
    invitation ??= here
    expect(here.top).toBeCloseTo(invitation.top, 2)
    expect(here.right).toBeCloseTo(invitation.right, 2)
    // All five invitations share one label size and pill size on a large board.
    expect(here.font, title).toBeCloseTo(invitation.font, 3)
    expect(here.width, title).toBeCloseTo(invitation.width, 2)
    expect(here.height, title).toBeCloseTo(invitation.height, 2)
    for (const [width, height] of [[1280, 720], [568, 320], [390, 844]] as const) {
      await page.setViewportSize({ width, height })
      await expect(next).toBeInViewport({ ratio: 1 })
      const rect = (await canvas.boundingBox())!
      const f = (await frame.boundingBox())!
      const b = (await next.boundingBox())!
      // Landscape keeps the button inside the frame; portrait puts it below the frame.
      if (width > height) {
        expect(b.x).toBeGreaterThanOrEqual(f.x)
        expect(b.y).toBeGreaterThanOrEqual(f.y)
        expect(b.x + b.width).toBeLessThanOrEqual(f.x + f.width)
        expect(b.y + b.height).toBeLessThanOrEqual(f.y + f.height)
      } else expect(b.y).toBeGreaterThanOrEqual(f.y + f.height)
      if (title === 'Bong bóng sắc màu') {
        // The floating bubble's centre moves within x 853..867, y 176..190; its tap radius is 1.08 × 78.
        const scale = 1200 / rect.width
        const [left, right] = [(b.x - rect.x) * scale, (b.x + b.width - rect.x) * scale]
        const [top, bottom] = [(b.y - rect.y) * scale, (b.y + b.height - rect.y) * scale]
        const dx = Math.max(0, left - 867, 853 - right)
        const dy = Math.max(0, top - 190, 176 - bottom)
        expect(Math.hypot(dx, dy), `bubble clearance at ${width}×${height}`).toBeGreaterThan(78 * 1.08)
      }
      for (const [x, y] of targets) {
        const top = await page.evaluate(([px, py]) => document.elementFromPoint(px!, py!)?.tagName,
          [rect.x + x * rect.width / 1200, rect.y + y * rect.height / 720])
        expect(top, `${title} (${x}, ${y}) at ${width}×${height}`).toBe('CANVAS')
      }
    }
  }
})

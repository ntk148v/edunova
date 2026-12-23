import { expect, test } from '@playwright/test'

test('same board across pointer modes', async ({ page, hasTouch }) => {
  await page.goto('./')
  const picnic = page.getByRole('button', { name: 'Bữa tiệc thỏ con' })
  const status = page.getByRole('status')
  const canvas = page.locator('canvas')
  const point = async (x: number, y: number) => {
    const rect = (await canvas.boundingBox())!
    return { x: rect.x + x * rect.width / 1200, y: rect.y + y * rect.height / 720 }
  }
  const tap = async (x: number, y: number) => {
    const p = await point(x, y)
    if (hasTouch) await page.touchscreen.tap(p.x, p.y)
    else await page.mouse.click(p.x, p.y)
  }
  const session = await page.context().newCDPSession(page)
  const drag = async (x: number, y: number, endX: number, endY: number, resize = false) => {
    const start = await point(x, y)
    const end = await point(endX, endY)
    if (hasTouch) {
      await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [start] })
      await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [end] })
    } else {
      await page.mouse.move(start.x, start.y)
      await page.mouse.down()
      await page.mouse.move(end.x, end.y, { steps: 6 })
    }
    if (resize) {
      await page.setViewportSize({ width: 1050, height: 870 })
      await expect(status).not.toContainText('Đang cầm')
    }
    if (hasTouch) await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
    else await page.mouse.up()
  }

  await page.getByRole('button', { name: 'Chơi ngay' }).click()
  await picnic.click()
  await expect(status).toContainText('Giỏ còn 1 củ', { timeout: 12000 })
  await drag(132, 565, 600, 533)
  await expect(status).toContainText('Đĩa 1 có 1 củ')
  const bell = () => tap(1068, 610)
  const next = page.getByRole('button', { name: 'Chơi tiếp' })
  await bell()
  await next.click()
  await expect(status).toContainText('Giỏ còn 2 củ')
  await tap(96, 565)
  await tap(360, 533)
  await expect(status).toContainText('Đĩa 1 có 1 củ')
  await drag(132, 565, 840, 533, true)
  await expect(status).toContainText('Giỏ còn 1 củ')
  await drag(132, 565, 360, 533)
  await bell()
  await expect(status).toContainText('Đĩa 1 có 2 củ')
  await expect(next).toBeHidden()
  await tap(190, 165)
  await expect(status).toContainText('Nova')
  await expect(status).toContainText('Đĩa 1 có 2 củ')
  await drag(320, 533, 840, 533)
  await expect(status).toContainText('Đĩa 2 có 1 củ')
  await drag(840, 533, 132, 625)
  await expect(status).toContainText('Giỏ còn 1 củ')
  await drag(132, 565, 840, 533)
  await bell()
  await expect(page.getByRole('button', { name: 'Chơi lại' })).toBeVisible()

  // Thoát returns to the map, where the picnic starts again from the demo.
  await page.getByRole('button', { name: 'Thoát' }).click()
  await expect(canvas).toHaveCount(0)
  await picnic.click()
  await expect(status).toContainText('Giỏ còn 1 củ', { timeout: 12000 })
  await expect(canvas).toHaveCount(1)
  await drag(132, 565, 600, 533)
  await expect(status).toContainText('Đĩa 1 có 1 củ')
})

test('a cancelled drag leaves the board intact through spare and equal sharing', async ({ page, hasTouch }) => {
  await page.addInitScript(() => {
    const play = HTMLAudioElement.prototype.play
    HTMLAudioElement.prototype.play = function () {
      if (this.src.endsWith('/picnic/bell.wav')) performance.mark('picnic.bell')
      return play.call(this)
    }
  })
  const bellHints = () => page.evaluate(() => performance.getEntriesByName('picnic.bell').length)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('./')
  await page.getByRole('button', { name: 'Chơi ngay' }).click()
  await page.getByRole('button', { name: 'Bữa tiệc thỏ con' }).click()
  const status = page.getByRole('status')
  await expect(status).toContainText('Giỏ còn 1 củ', { timeout: 12000 })
  const canvas = page.locator('canvas')
  const pick = async (x: number, y: number) => {
    const rect = (await canvas.boundingBox())!
    const position = { x: x * rect.width / 1200, y: y * rect.height / 720 }
    if (hasTouch) await canvas.tap({ position })
    else await canvas.click({ position })
  }
  const place = async (x: number, y: number) => {
    await pick(132, 565)
    await pick(x, y)
  }
  const next = async () => {
    await pick(1068, 610)
    await page.getByRole('button', { name: 'Chơi tiếp' }).click()
  }
  const afterDemo = await bellHints()
  await place(600, 533)
  expect(await bellHints()).toBe(afterDemo + 1)
  await next()
  await place(360, 533)
  await pick(132, 565)
  await expect(status).toContainText('Đang cầm')
  await canvas.dispatchEvent('pointercancel')
  await pick(840, 533)
  await expect(status).toContainText('Giỏ còn 1 củ')
  await place(840, 533)
  expect(await bellHints()).toBe(afterDemo + 2)
  await next()
  const beforeSpare = await bellHints()
  await place(600, 576)
  await place(960, 460)
  await place(240, 460)
  await expect(status).toContainText('Giỏ còn 1 củ')
  expect(await bellHints()).toBe(beforeSpare)
  await next()
  for (const x of [384, 816, 816, 384]) await place(x, 547)
  await expect(status).toContainText('Đĩa 1 có 2 củ. Đĩa 2 có 2 củ')
  await pick(1068, 610)
  await expect(page.getByRole('button', { name: 'Chơi lại' })).toBeVisible()
})

import { expect, test, type Page } from '@playwright/test'

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

/** Reach the two-friend round: level 1 from free play, or after the forced demo in ?pilot. */
async function startPair(page: Page, pilot = false) {
  await page.goto(pilot ? './?pilot' : './')
  await button(page, 'Chơi ngay').click()
  if (!pilot) await button(page, 'Bữa tiệc thỏ con').click()
  const status = page.getByRole('status')
  await expect(status).toContainText('Giỏ còn 1 củ', { timeout: 12000 })
  const canvas = page.locator('canvas')
  const pick = async (x: number, y: number) => {
    const rect = (await canvas.boundingBox())!
    await canvas.click({ position: { x: x * rect.width / 1200, y: y * rect.height / 720 } })
  }
  if (pilot) {
    await pick(132, 565)
    await pick(600, 533)
    await pick(1068, 610)
    await button(page, 'Chơi tiếp').click()
  } else {
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Con mời Bông ăn cà rốt nhé!')
    await button(page, 'Thử thách').click()
  }
  await expect(status).toContainText('Giỏ còn 2 củ')
  return pick
}

async function servePair(pick: (x: number, y: number) => Promise<void>) {
  for (const x of [360, 840]) {
    await pick(132, 565)
    await pick(x, 533)
  }
  await pick(1068, 610)
}

test('one hint counts as assistance through exit, reload and cancelled reset', async ({ page }) => {
  const pick = await startPair(page)
  await pick(190, 165)
  await expect(page.getByRole('status')).toContainText('Nova')
  await expect(page.getByRole('status')).toContainText('Giỏ còn 2 củ')
  await servePair(pick)
  await expect(button(page, 'Màn tiếp')).toBeVisible()
  // A helped round still earns the picnic star. The tip waits in the parent corner, not on the map.
  await button(page, 'Thoát').click()
  await expect(page.locator('canvas')).toHaveCount(0)
  await expect(page.getByText('Ngôi sao mới!')).toBeVisible()
  await expect(page.getByText(/bốn chiếc khăn/)).toHaveCount(0)
  await page.reload()
  await button(page, 'Phụ huynh').click()
  await expect(page.getByText(/bốn chiếc khăn/)).toBeVisible()
  await expect(page.getByText('Làm sau gợi ý')).toHaveCount(1)
  await expect(page.getByText('Tự làm')).toHaveCount(0)
  await page.evaluate(() => localStorage.setItem('other', 'keep'))
  await button(page, 'Xóa tiến trình').click()
  await button(page, 'Hủy').click()
  await expect(page.getByText('Làm sau gợi ý')).toBeVisible()
  await button(page, 'Xóa tiến trình').click()
  await button(page, 'Xác nhận xóa').click()
  await expect(page.getByText('Làm sau gợi ý')).toBeHidden()
  expect(await page.evaluate(() => localStorage.getItem('edunova.v1'))).toBeNull()
  expect(await page.evaluate(() => localStorage.getItem('other'))).toBe('keep')
})

test('leaving a level midway records nothing and keeps the finished level', async ({ page }) => {
  const pick = await startPair(page)
  await servePair(pick)
  await button(page, 'Màn tiếp').click()
  await expect(page.getByRole('status')).toContainText('Giỏ còn 3 củ')
  await pick(132, 565)
  await pick(600, 576)
  await button(page, 'Thoát').click()
  await button(page, 'Quay lại').click()
  await button(page, 'Phụ huynh').click()
  await expect(page.locator('.parents dl > div')).toHaveCount(7)
  await expect(page.getByText('Tự làm')).toHaveCount(1)
  await expect(page.getByText('Chưa hoàn thành')).toHaveCount(0)
  await expect(page.getByText('Chưa chơi')).toHaveCount(6)
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('edunova.v1')!).results))
    .toEqual([{ game: 'picnic', task: 'pair', skill: 'one-to-one', outcome: 'independent' }])
})

test('?pilot: stopping a guided task keeps earlier results and excludes the demo', async ({ page }) => {
  const pick = await startPair(page, true)
  await button(page, 'Nghe lại').click()
  await servePair(pick)
  await button(page, 'Chơi tiếp').click()
  await expect(page.getByRole('status')).toContainText('Giỏ còn 4 củ')
  await button(page, 'Thoát').click()
  await button(page, 'Đóng gợi ý').click()
  await button(page, 'Phụ huynh').click()
  await expect(page.getByText('Tự làm')).toHaveCount(1)
  await expect(page.getByText('Chưa hoàn thành')).toHaveCount(1)
  // The pilot lists only its three picnic tasks; share is unplayed.
  await expect(page.getByText('Chưa chơi')).toHaveCount(1)
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('edunova.v1')!).results))
    .toEqual([
      { game: 'picnic', task: 'spare', skill: 'one-to-one', outcome: 'incomplete' },
      { game: 'picnic', task: 'pair', skill: 'one-to-one', outcome: 'independent' },
    ])
})

test('family layout and volume persist independently of camera choice', async ({ page }) => {
  await page.goto('./')
  await expect(button(page, 'Phụ huynh')).toBeVisible()
  await button(page, 'Phụ huynh').click()
  const volume = page.getByRole('slider', { name: 'Âm lượng' })
  await volume.press('Home')
  await page.getByRole('checkbox', { name: 'Chế độ gia đình' }).check()
  await page.reload()
  await expect(button(page, 'Bật âm thanh')).toBeVisible()
  await button(page, 'Phụ huynh').click()
  await expect(volume).toHaveValue('0')
  await expect(page.getByRole('checkbox', { name: 'Chế độ gia đình' })).toBeChecked()
  await button(page, 'Quay lại').click()
  await button(page, 'Chơi ngay').click()
  await button(page, 'Bữa tiệc thỏ con').click()
  await expect(page.locator('[data-family="true"] canvas')).toBeVisible()
})

test('storage failures leave settings usable and warn when a previous save may remain', async ({ page }) => {
  await page.goto('./')
  await page.evaluate(() => {
    localStorage.setItem('edunova.v1', 'invalid')
    Storage.prototype.setItem = Storage.prototype.removeItem = () => { throw new DOMException('blocked') }
  })
  await button(page, 'Phụ huynh').click()
  await page.getByRole('slider').press('Home')
  await expect(page.getByRole('alert')).toContainText('phiên này')
  await button(page, 'Xóa tiến trình').click()
  await button(page, 'Xác nhận xóa').click()
  await expect(page.getByText(/Không thể xác nhận/)).toBeVisible()
  await button(page, 'Quay lại').click()
  await button(page, 'Chơi ngay').click()
  await button(page, 'Bữa tiệc thỏ con').click()
  await expect(page.locator('canvas')).toBeVisible()
})

test('the ?pilot offline tip keeps Nova and the parent button separately reachable', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await page.goto('./?pilot')
  await button(page, 'Chơi ngay').click()
  await button(page, 'Thoát').click()
  await expect(page.getByText(/bốn chiếc khăn/)).toBeVisible()
  await button(page, 'Nghe Nova hướng dẫn').click({ timeout: 3000 })
  await button(page, 'Phụ huynh').click()
  await expect(page.getByRole('heading', { name: 'Góc phụ huynh' })).toBeVisible()
})

test('a reset reaches an open parent view and muting in that tab keeps results erased', async ({ page, context }) => {
  await page.goto('./')
  await page.evaluate(() => localStorage.setItem('edunova.v1', JSON.stringify({
    version: 1,
    results: [{ game: 'picnic', task: 'pair', skill: 'one-to-one', outcome: 'independent' }],
    settings: { volume: 0.5, family: true },
  })))
  await page.reload()
  const other = await context.newPage()
  await other.goto('./')
  for (const tab of [page, other]) {
    await button(tab, 'Phụ huynh').click()
    await expect(tab.getByText('Tự làm')).toBeVisible()
  }

  await button(page, 'Xóa tiến trình').click()
  await button(page, 'Xác nhận xóa').click()
  await expect.soft(other.getByText('Tự làm')).toBeHidden()
  await expect.soft(other.getByRole('checkbox')).not.toBeChecked()
  await button(other, 'Quay lại').click()
  await button(other, 'Tắt âm thanh').click()
  expect(await other.evaluate(() => JSON.parse(localStorage.getItem('edunova.v1')!)))
    .toEqual({ version: 1, results: [], settings: { volume: 0, family: false } })
  await expect(page.getByRole('slider')).toHaveValue('0')
})

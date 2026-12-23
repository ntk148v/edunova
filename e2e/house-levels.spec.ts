import { expect, test, type Page } from '@playwright/test'
import { button, choose } from './hand-fixture'

const saved = (page: Page) => page.evaluate(() =>
  JSON.parse(localStorage.getItem('edunova.v1') ?? '{}').results ?? [])

const result = (outcome: string) => ({ game: 'house', task: 'circle', skill: 'shape-matching', outcome })

function playAt(page: Page, touch: boolean) {
  const canvas = page.locator('canvas')
  return async (x: number, y: number) => {
    const rect = (await canvas.boundingBox())!
    const position = { x: x * rect.width / 1200, y: y * rect.height / 720 }
    if (touch) await canvas.tap({ position })
    else await canvas.click({ position })
  }
}

// Sockets on the cottage. In levels 2..6 any point on the cottage is a drop on the next lit hole.
const door = [840, 460] as const
const roof = [840, 268] as const

test('levels 1 to 3 advance with Màn tiếp: circle, square among warm shades, triangle on the roof', async ({ page, hasTouch }) => {
  await page.goto('./')
  const hit = playAt(page, hasTouch)
  const status = page.getByRole('status')
  await choose(page, 'Ngôi nhà hình khối')
  await expect(status).toContainText('Chơi tự do', { timeout: 12000 })
  await button(page, 'Thử thách').click()
  await expect(page.getByText('Màn 1/6')).toBeVisible()
  // Level 1 keeps the first layout: circle at (150, 540) into the round door.
  await hit(150, 540)
  await hit(...door)
  await expect(status).toContainText('Khối tròn đã vừa ô cửa')

  // All levels share one latest result for this activity.
  await expect.poll(() => saved(page)).toEqual([result('independent')])
  await button(page, 'Màn tiếp').click()
  await expect(page.getByText('Màn 2/6')).toBeVisible()
  await expect(status).toContainText('Ghép khối vuông vào chỗ sáng')
  // A warm circle at (320, 630) does not fit the square door and goes back to the mat.
  await hit(320, 630)
  await hit(...door)
  await expect(status).toContainText('Khối tròn chưa vừa chỗ sáng')
  await page.waitForTimeout(700)
  await hit(400, 490)
  await hit(...door)
  await expect(status).toContainText('Ngôi nhà đã ghép xong')

  // All levels share one latest result for this activity.
  await expect.poll(() => saved(page)).toEqual([result('independent')])
  await button(page, 'Màn tiếp').click()
  await expect(page.getByText('Màn 3/6')).toBeVisible()
  await expect(status).toContainText('Ghép khối tam giác vào chỗ sáng')
  await hit(530, 470)
  await hit(...roof)
  await expect(status).toContainText('Ngôi nhà đã ghép xong')
  await expect(button(page, 'Màn tiếp')).toBeVisible()
  await expect.poll(() => saved(page)).toEqual([result('independent')])
})

test('Chọn màn opens level 6: four shapes in order, two wrong tries bring a hint and count as helped', async ({ page, hasTouch }) => {
  await page.goto('./')
  const hit = playAt(page, hasTouch)
  const status = page.getByRole('status')
  await choose(page, 'Ngôi nhà hình khối')
  await expect(status).toContainText('Chơi tự do', { timeout: 12000 })
  await button(page, 'Chọn màn').click()
  await page.getByRole('dialog').getByRole('button', { name: 'Màn 6', exact: true }).click()
  await expect(page.getByText('Màn 6/6')).toBeVisible()
  await expect(status).toContainText('Ghép khối tròn vào chỗ sáng (khối 1/4)')

  // The diamond looks like a square but fits nothing. Two misses on one step light a fitting circle.
  for (let i = 0; i < 2; i++) {
    await hit(160, 620)
    await hit(...door)
    await expect(status).toContainText('Khối thoi chưa vừa chỗ sáng')
    await page.waitForTimeout(700)
  }
  // Order: circle (right window), triangle (roof), circle (left window), square (door).
  await hit(480, 610)
  await hit(...door)
  await expect(status).toContainText('Ghép khối tam giác vào chỗ sáng (khối 2/4)')
  await hit(400, 490)
  await hit(...roof)
  await expect(status).toContainText('(khối 3/4)')
  // A square is not next yet; it returns to the mat.
  await hit(250, 500)
  await hit(...door)
  await expect(status).toContainText('Khối vuông chưa vừa chỗ sáng')
  await page.waitForTimeout(700)
  await hit(320, 630)
  await hit(...door)
  await expect(status).toContainText('(khối 4/4)')
  await hit(250, 500)
  await hit(...door)
  await expect(status).toContainText('Ngôi nhà đã ghép xong')
  await expect(button(page, 'Chơi lại')).toBeVisible()
  await expect(button(page, 'Màn tiếp')).toHaveCount(0)
  await expect.poll(() => saved(page)).toEqual([result('helped')])

  // Level 6 again uses the other goal: square, circle, square, triangle.
  await button(page, 'Chơi lại').click()
  await expect(page.getByText('Màn 6/6')).toBeVisible()
  await expect(status).toContainText('Ghép khối vuông vào chỗ sáng (khối 1/4)')
  await hit(250, 500)
  await hit(...door)
  await hit(160, 620)
  await hit(...door)
  await hit(110, 480)
  await hit(...door)
  await hit(530, 470)
  await hit(...roof)
  await expect(status).toContainText('Ngôi nhà đã ghép xong')
  await expect.poll(() => saved(page)).toEqual([result('independent')])

  // From a finished level, the picker can go straight back to level 4.
  await button(page, 'Chọn màn').click()
  await page.getByRole('dialog').getByRole('button', { name: 'Màn 4', exact: true }).click()
  await expect(page.getByText('Màn 4/6')).toBeVisible()
  await expect(status).toContainText('Ghép khối vuông vào chỗ sáng (khối 1/2)')
  await hit(160, 620)
  await hit(...door)
  await hit(110, 480)
  await hit(...roof)
  await expect(status).toContainText('Ngôi nhà đã ghép xong')
  await expect(button(page, 'Màn tiếp')).toBeVisible()
})

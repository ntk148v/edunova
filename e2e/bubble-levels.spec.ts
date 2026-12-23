import { expect, test, type Page } from '@playwright/test'
import { button, choose } from './hand-fixture'

const saved = (page: Page) => page.evaluate(() =>
  JSON.parse(localStorage.getItem('edunova.v1') ?? '{}').results ?? [])

function playAt(page: Page, touch: boolean) {
  const canvas = page.locator('canvas')
  return async (x: number, y: number) => {
    const rect = (await canvas.boundingBox())!
    const position = { x: x * rect.width / 1200, y: y * rect.height / 720 }
    if (touch) await canvas.tap({ position })
    else await canvas.click({ position })
  }
}

const bell = [1050, 590] as const
const level = (page: Page, n: number) => expect(page.getByRole('heading', { name: new RegExp(`Màn ${n}/6`) })).toBeVisible()

async function open(page: Page) {
  await page.goto('./')
  await choose(page, 'Bong bóng sắc màu')
  await expect(page.getByRole('status')).toContainText('Chơi tự do', { timeout: 12000 })
}

async function pick(page: Page, n: number) {
  await button(page, 'Chọn màn').click()
  await button(page, `Màn ${n}`).click()
  await level(page, n)
}

test('level 2 counts three of four: too many resets, three rings true, then level 3 shows six', async ({ page, hasTouch }) => {
  await open(page)
  const hit = playAt(page, hasTouch)
  const status = page.getByRole('status')
  await button(page, 'Thử thách').click()
  await level(page, 1)
  await hit(270, 320)
  await hit(600, 260)
  await hit(...bell)
  await button(page, 'Màn tiếp').click()
  await level(page, 2)
  await expect(status).toContainText('Còn 4 quả')
  for (const [x, y] of [[220, 300], [470, 190], [720, 300], [980, 200]] as const) await hit(x, y)
  await hit(...bell)
  // Too many: all bubbles come back and nothing is saved for this level.
  await expect(status).toContainText('vỡ 0 quả')
  for (const [x, y] of [[220, 300], [470, 190], [980, 200]] as const) await hit(x, y)
  await hit(...bell)
  await expect(status).toContainText('ba quả')
  await expect(button(page, 'Màn tiếp')).toBeVisible()
  expect((await saved(page)).at(-1)).toMatchObject({ game: 'bubbles', task: 'count', skill: 'counting', outcome: 'independent' })
  await button(page, 'Màn tiếp').click()
  await level(page, 3)
  await expect(status).toContainText('Còn 6 quả')
})

test('picker opens level 4: a wrong symbol stays, the order pops, the bell confirms, then level 5', async ({ page, hasTouch }) => {
  await open(page)
  const hit = playAt(page, hasTouch)
  const status = page.getByRole('status')
  await pick(page, 4)
  await expect(status).toContainText('Mẫu: ngôi sao, trái tim')
  // Heart is in the pattern but not next; it shakes and stays.
  await hit(230, 290)
  await expect(status).toContainText('Đã đúng 0 trên 2')
  await hit(740, 280)
  await expect(status).toContainText('Đã đúng 1 trên 2')
  // The bell before the end judges nothing and resets nothing.
  await hit(...bell)
  await expect(status).toContainText('Đã đúng 1 trên 2')
  await hit(230, 290)
  await expect(status).toContainText('Gõ chuông khi xong')
  expect(await saved(page)).toEqual([])
  await hit(...bell)
  await expect(status).toContainText('đúng thứ tự')
  // One wrong tap is not help.
  expect((await saved(page)).at(-1)).toMatchObject({ game: 'bubbles', task: 'count', outcome: 'independent' })
  await button(page, 'Màn tiếp').click()
  await level(page, 5)
  await expect(status).toContainText('Mẫu: trái tim, hình tròn, ngôi sao')
})

test('level 6 repeats a symbol; two wrong taps show a hint and count as help; replay changes the layout', async ({ page, hasTouch }) => {
  await open(page)
  const hit = playAt(page, hasTouch)
  const status = page.getByRole('status')
  await pick(page, 6)
  await expect(status).toContainText('Mẫu: ngôi sao, trái tim, ngôi sao, mặt trăng')
  await hit(190, 190)
  await hit(190, 190)
  await expect(status).toContainText('Đã đúng 0 trên 4')
  for (const [x, y] of [[440, 170], [950, 180], [280, 430], [190, 190]] as const) await hit(x, y)
  await expect(status).toContainText('Đã đúng 4 trên 4')
  await hit(...bell)
  await expect(button(page, 'Chơi lại')).toBeVisible()
  await expect(button(page, 'Màn tiếp')).toHaveCount(0)
  expect((await saved(page)).at(-1)).toMatchObject({ game: 'bubbles', task: 'count', outcome: 'helped' })
  await button(page, 'Chơi lại').click()
  await level(page, 6)
  await expect(status).toContainText('Mẫu: hình tròn, hình vuông, hình tròn, trái tim')
})

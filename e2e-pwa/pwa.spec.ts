import { expect, test } from '@playwright/test'

const BASE = '/manabi-train/'

function starSave() {
  return {
    version: 1,
    stars: { 'jr-kyoto.osaka': 3 },
    attempts: [],
    stats: {},
    stationStats: {},
    customLines: [],
    customQuestions: [],
    hiddenQuestionIds: [],
    unlockedUpTo: {},
    selectedTrainId: 'futsu',
    settings: { questionsPerStation: 5, autoSpeak: false, sound: false },
  }
}

test('base の下で 404 がない', async ({ page, request }) => {
  const bad: string[] = []
  page.on('response', (r) => {
    if (r.status() >= 400) bad.push(`${r.status()} ${r.url()}`)
  })
  await page.goto(BASE)
  await expect(page.getByTestId('start-button')).toBeVisible()
  await page.waitForLoadState('networkidle')

  const manifestHref = await page.locator('link[rel=manifest]').getAttribute('href')
  expect(manifestHref).toBeTruthy()
  const manifestUrl = new URL(manifestHref!, page.url()).href
  const manifest = await (await request.get(manifestUrl)).json()
  expect(manifest.name).toBe('まなびれっしゃ')
  expect(manifest.icons).toHaveLength(3)
  for (const icon of manifest.icons) {
    const res = await request.get(new URL(icon.src, manifestUrl).href)
    expect(res.status(), icon.src).toBe(200)
  }

  const touchIcon = await page.locator('link[rel=apple-touch-icon]').getAttribute('href')
  expect(touchIcon).toMatch(/^\/manabi-train\//)
  expect((await request.get(new URL(touchIcon!, page.url()).href)).status()).toBe(200)
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /noindex/)
  expect(bad).toEqual([])
})

test('オフラインでも 起動できる', async ({ page, context }) => {
  await page.addInitScript((json) => {
    if (!localStorage.getItem('manabi.v1')) localStorage.setItem('manabi.v1', json)
  }, JSON.stringify(starSave()))
  await page.goto(BASE)
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready
  })
  await page.reload()
  await expect(page.getByTestId('start-button')).toBeVisible()

  await context.setOffline(true)
  await page.reload()
  await page.getByTestId('start-button').click()
  await expect(page.getByLabel('ほし 3こ')).toBeVisible()
})

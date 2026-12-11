import { expect, test, type Page } from '@playwright/test'

// 第6.5段階：組みこみの問題は 漢字に ふりがな。画面に 記法（{ | }）が 出ないこと
function save(unlockedUpTo: Record<string, number>) {
  return {
    version: 1, stars: {}, attempts: [], stats: {}, hiddenQuestionIds: [], customLines: [], customQuestions: [],
    unlockedUpTo, selectedTrainId: 'futsu', settings: { questionsPerStation: 5, autoSpeak: false, sound: false },
  }
}

async function open(page: Page, unlockedUpTo: Record<string, number>, lineId: string, stationId: string) {
  await page.addInitScript((json) => localStorage.setItem('manabi.v1', json), JSON.stringify(save(unlockedUpTo)))
  await page.goto('/')
  await page.getByTestId('start-button').click()
  await page.getByTestId(`line-${lineId}`).click()
  await page.getByTestId(`station-${stationId}`).click()
  await page.getByTestId('depart-button').click()
}

const NO_MARKUP = /^[^{}|]*$/

test('はんたいの ことば（大山崎）は 大きな ことばにも ふりがな', async ({ page }) => {
  await open(page, { 'hankyu-kyoto': 30 }, 'hankyu-kyoto', 'hankyu-kyoto.oyamazaki')
  const display = page.getByTestId('question-display')
  await expect(display).toHaveText(NO_MARKUP)
  await expect(display.locator('ruby').first()).toBeVisible()
  await expect(page.getByTestId('question-text')).toHaveText(NO_MARKUP)
  await expect(page.getByTestId('question-text').locator('ruby').first()).toBeVisible()
})

test('大阪空港（地図の 出動）の 問題文に 記法の 文字が 出ない', async ({ page }) => {
  await open(page, { 'osaka-monorail': 30 }, 'osaka-monorail', 'osaka-monorail.osaka-airport')
  const text = page.getByTestId('question-text')
  await expect(text).toHaveText(NO_MARKUP)
  await expect(text.locator('ruby').first()).toBeVisible()
})

test('長岡京（文章題）の 問題文と こたえあわせに 記法の 文字が 出ない', async ({ page }) => {
  await open(page, { 'jr-kyoto': 30 }, 'jr-kyoto', 'jr-kyoto.nagaokakyo')
  const text = page.getByTestId('question-text')
  await expect(text).toHaveText(NO_MARKUP)
  await expect(text.locator('ruby').first()).toBeVisible()
  if (await page.getByTestId('choice-0').isVisible()) {
    await page.getByTestId('choice-0').click()
  } else {
    await page.getByTestId('numpad-1').click()
    await page.getByTestId('numpad-ok').click()
  }
  await expect(page.getByTestId('feedback')).toHaveText(NO_MARKUP)
  await expect(page.locator('main')).toHaveText(NO_MARKUP)
})

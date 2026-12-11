import { expect, test, type Page } from '@playwright/test'

const LINE_ID = 'custom-test0001'

function baseSave(over: Record<string, unknown> = {}) {
  return {
    version: 1,
    stars: {},
    attempts: [],
    stats: {},
    hiddenQuestionIds: [],
    customLines: [],
    customQuestions: [],
    unlockedUpTo: {},
    selectedTrainId: 'futsu',
    settings: { questionsPerStation: 5, autoSpeak: false, sound: false },
    ...over,
  }
}

/** 答えが「1」の かずの もんだい n 問の 特別路線 */
function customSave(count: number, line: Record<string, unknown> = {}, over: Record<string, unknown> = {}) {
  return baseSave({
    customLines: [{ lineId: LINE_ID, name: 'おうち線', color: '#E4007F', solver: 'child', stationNames: ['こうえん'], ...line }],
    customQuestions: Array.from({ length: count }, (_, i) => ({
      id: `custom-q-test000${i}`,
      type: 'number_input',
      text: `いちは いくつ？ ${i}`,
      answer: 1,
      lineId: LINE_ID,
      createdAt: `2026-12-11T00:0${i}:00Z`,
    })),
    ...over,
  })
}

async function seed(page: Page, save: object) {
  await page.addInitScript((json) => localStorage.setItem('manabi.v1', json), JSON.stringify(save))
}

async function answerOnes(page: Page, n: number) {
  for (let i = 0; i < n; i++) {
    await page.getByTestId('numpad-1').click()
    await page.getByTestId('numpad-ok').click()
    await page.getByTestId('next-button').click()
  }
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
})

test('seed した 特別路線の駅を 遊べる', async ({ page }) => {
  await seed(page, customSave(5))
  await page.reload()
  await page.getByTestId('start-button').click()
  await expect(page.getByLabel('ほし 0こ')).toBeVisible()
  await page.getByTestId(`custom-line-${LINE_ID}`).click()
  await page.getByTestId(`station-${LINE_ID}.1`).click()
  await expect(page.getByText('こうえん').first()).toBeVisible()
  await page.getByTestId('depart-button').click()
  await answerOnes(page, 5)
  await expect(page.getByTestId('result-stars')).toHaveText('★★★')
  await page.getByTestId('home-button').click()
  await expect(page.getByLabel('ほし 3こ')).toBeVisible()
})

test('問題が 3 問の 特別路線は あと 2 もん', async ({ page }) => {
  await seed(page, customSave(3))
  await page.reload()
  await page.getByTestId('start-button').click()
  await page.getByTestId(`custom-line-${LINE_ID}`).click()
  await expect(page.getByTestId('next-station-hint')).toContainText('あと 2もんで')
})

async function makeChoice(page: Page, text: string, answer: string, wrongs: string[]) {
  await page.getByTestId('kind-choice').click()
  await page.getByTestId('text-input').fill(text)
  await page.getByTestId('text-next').click()
  await page.getByTestId('answer-input').fill(answer)
  for (const [i, w] of wrongs.entries()) await page.getByTestId(`wrong-input-${i}`).fill(w)
  await page.getByTestId('answer-next').click()
  await page.getByTestId('save-question').click()
}

async function makeNumber(page: Page, text: string, digits: string) {
  await page.getByTestId('kind-number').click()
  await page.getByTestId('text-input').fill(text)
  await page.getByTestId('text-next').click()
  for (const d of digits) await page.getByTestId(`numpad-${d}`).click()
  await page.getByTestId('numpad-ok').click()
  await page.getByTestId('explanation-input').fill('ゆびで かぞえよう')
  await page.getByTestId('save-question').click()
}

async function newLine(page: Page, name: string, solver: 'child' | 'adult' = 'child') {
  await page.getByTestId('start-button').click()
  await page.getByTestId('make-button').click()
  await page.getByTestId('make-new-line').click()
  await page.getByTestId('line-name-input').fill(name)
  await page.getByTestId('color-2').click()
  await page.getByTestId(`solver-${solver}`).click()
  await page.getByTestId('line-create').click()
}

test('路線を作って 5 問つくると 駅ができて 名前をつけられる', async ({ page }) => {
  await page.reload()
  await newLine(page, 'おうち線')
  await makeChoice(page, 'あかい くだものは？', 'りんご', ['バナナ', 'メロン', 'ぶどう'])
  await page.getByTestId('make-more').click()
  await makeChoice(page, 'そらの いろは？', 'あお', ['きいろ'])
  await page.getByTestId('make-more').click()
  await makeChoice(page, 'なく どうぶつは？', 'いぬ', ['いし', 'き'])
  await page.getByTestId('make-more').click()
  await makeNumber(page, 'てのゆびは なんぼん？', '5')
  await page.getByTestId('make-more').click()
  await makeNumber(page, 'あしは なんぼん？', '2')
  await expect(page.getByText('あたらしい えきが できた！')).toBeVisible()
  await page.getByTestId('station-name-input').fill('こうえん')
  await page.getByTestId('station-name-save').click()
  await page.getByTestId('home-button').click()

  const line = page.getByTestId(/^custom-line-custom-/)
  await expect(line).toContainText('おうち線')
  await line.click()
  await page.getByRole('button', { name: /こうえん/ }).click()
  await page.getByTestId('depart-button').click()
  for (let i = 0; i < 5; i++) {
    await expect(page.getByTestId('question-text')).toBeVisible()
    if (await page.getByTestId('choice-0').isVisible()) {
      const text = (await page.getByTestId('question-text').textContent()) ?? ''
      const answer = text.includes('くだもの') ? 'りんご' : text.includes('そら') ? 'あお' : 'いぬ'
      await page.getByRole('button', { name: answer, exact: true }).click()
    } else {
      const text = (await page.getByTestId('question-text').textContent()) ?? ''
      await page.getByTestId(text.includes('ゆび') ? 'numpad-5' : 'numpad-2').click()
      await page.getByTestId('numpad-ok').click()
    }
    await page.getByTestId('next-button').click()
  }
  await expect(page.getByTestId('result-stars')).toHaveText('★★★')
})

test('たりない ところが あると つぎへ すすめない', async ({ page }) => {
  await page.reload()
  await newLine(page, 'しゅつだい線')
  await page.getByTestId('kind-choice').click()
  await expect(page.getByTestId('text-next')).toBeDisabled()
  await expect(page.getByText('もんだいを かいてね')).toBeVisible()
  await page.getByTestId('text-input').fill('どっち？')
  await page.getByTestId('text-next').click()
  await page.getByTestId('answer-input').fill('みぎ')
  await page.getByTestId('wrong-input-0').fill('みぎ ')
  await expect(page.getByText('おなじ こたえが あるよ')).toBeVisible()
  await expect(page.getByTestId('answer-next')).toBeDisabled()
  await page.getByTestId('wrong-input-0').fill('ひだり')
  await expect(page.getByTestId('answer-next')).toBeEnabled()
})

test('4 問目までは あと N もん', async ({ page }) => {
  await page.reload()
  await newLine(page, 'おうち線')
  for (let i = 0; i < 3; i++) {
    await makeNumber(page, `${i}たす 1は？`, String(i + 1))
    if (i < 2) await page.getByTestId('make-more').click()
  }
  await expect(page.getByTestId('make-hint')).toContainText('あと 2もんで えきが できるよ')
})

test('出題数 7 でも 特別路線の駅は 5 問', async ({ page }) => {
  await seed(page, customSave(5, {}, { settings: { questionsPerStation: 7, autoSpeak: false, sound: false } }))
  await page.reload()
  await page.getByTestId('start-button').click()
  await page.getByTestId(`custom-line-${LINE_ID}`).click()
  await page.getByTestId(`station-${LINE_ID}.1`).click()
  await page.getByTestId('depart-button').click()
  await answerOnes(page, 5)
  await expect(page.getByTestId('result-stars')).toHaveText('★★★')
  await expect(page.getByText('5もん ちゅう 5もん せいかい')).toBeVisible()
})

test('おとなが とく線の リザルトは ★だけ', async ({ page }) => {
  // ★9 から：こどもの線なら ★3 で かいそく が なかまに なる
  const stars = { 'jr-kyoto.osaka': 3, 'jr-kyoto.shin-osaka': 3, 'jr-kyoto.higashi-yodogawa': 3 }
  await seed(page, customSave(5, { solver: 'adult' }, { stars }))
  await page.reload()
  await page.getByTestId('start-button').click()
  await page.getByTestId(`custom-line-${LINE_ID}`).click()
  await page.getByTestId(`station-${LINE_ID}.1`).click()
  await page.getByTestId('depart-button').click()
  await answerOnes(page, 5)
  await expect(page.getByTestId('result-stars')).toHaveText('★★★')
  await expect(page.getByTestId('unlock-card')).toHaveCount(0)
  await page.getByTestId('home-button').click()
  await expect(page.getByLabel('ほし 9こ')).toBeVisible()
})

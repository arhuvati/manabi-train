import { expect, test, type Page } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.getByTestId('start-button').click()
})

/** 🔧 を ms ミリ秒 おしてから 離す */
async function holdParentButton(page: Page, ms: number) {
  const box = (await page.getByTestId('parent-button').boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  await page.waitForTimeout(ms)
  await page.mouse.up()
}

async function typeNumber(page: Page, n: number) {
  for (const d of String(n)) await page.getByTestId(`numpad-${d}`).click()
  await page.getByTestId('numpad-ok').click()
}

async function readPasscode(page: Page): Promise<{ a: number; b: number }> {
  const text = (await page.getByTestId('passcode-question').textContent())!
  const m = text.match(/(\d)\s*×\s*(\d)/)!
  return { a: Number(m[1]), b: Number(m[2]) }
}

async function enterParent(page: Page) {
  await holdParentButton(page, 3300)
  const { a, b } = await readPasscode(page)
  await typeNumber(page, a * b)
  await expect(page.getByTestId('parent-screen')).toBeVisible()
}

test('🔧を 3秒 長押しして かけ算に こたえると 保護者画面', async ({ page }) => {
  await enterParent(page)
  for (const t of ['status', 'weak', 'questions', 'unlock', 'custom', 'settings']) {
    await expect(page.getByTestId(`tab-${t}`)).toBeVisible()
  }
})

test('🔧を すぐ離すと 入れない', async ({ page }) => {
  await holdParentButton(page, 500)
  await page.waitForTimeout(3000)
  await expect(page.getByTestId('passcode-question')).toHaveCount(0)
  for (let i = 0; i < 10; i++) await page.getByTestId('parent-button').click()
  await page.waitForTimeout(500)
  await expect(page.getByTestId('passcode-question')).toHaveCount(0)
  await expect(page.getByTestId('collection-button')).toBeVisible()
})

test('かけ算を まちがえると 別の問題になり 入れない', async ({ page }) => {
  await holdParentButton(page, 3300)
  const { a, b } = await readPasscode(page)
  await typeNumber(page, a * b + 1)
  await expect(page.getByTestId('passcode-wrong')).toBeVisible()
  await expect(page.getByTestId('parent-screen')).toHaveCount(0)
  // 新しい問題でも 入れる（同じ数字が出ることもあるので 読み直す）
  const next = await readPasscode(page)
  await typeNumber(page, next.a * next.b)
  await expect(page.getByTestId('parent-screen')).toBeVisible()
})

test('パスコードから もどる と ホーム', async ({ page }) => {
  await holdParentButton(page, 3300)
  await page.getByTestId('passcode-back').click()
  await expect(page.getByTestId('collection-button')).toBeVisible()
})

test('保護者画面から ホームへ もどれる', async ({ page }) => {
  await enterParent(page)
  await page.getByTestId('parent-home').click()
  await expect(page.getByTestId('collection-button')).toBeVisible()
})

async function openTab(page: Page, tab: string) {
  await page.getByTestId(`tab-${tab}`).click()
}

test('駅の開放で 開けた駅が ホームの路線で 開いている', async ({ page }) => {
  await enterParent(page)
  await openTab(page, 'unlock')
  await page.getByTestId('unlock-select-hankyu-kyoto').selectOption('5')
  await page.getByTestId('parent-home').click()
  await page.getByTestId('line-hankyu-kyoto').click()
  await expect(page.getByTestId('station-hankyu-kyoto.awaji')).toBeEnabled()
  await expect(page.getByTestId('station-hankyu-kyoto.kamishinjo')).toBeDisabled()
})

test('問題で 出さないに した問題は 出せる問題の数が へる', async ({ page }) => {
  await enterParent(page)
  await openTab(page, 'questions')
  await page.getByTestId('q-line-select').selectOption('hankyu-kyoto')
  await page.getByTestId('q-station-select').selectOption('hankyu-kyoto.oyamazaki')
  const count = page.getByTestId('available-count')
  const before = Number((await count.textContent())!.match(/\d+/)![0])
  await page.getByTestId('hide-ja.opposite.01').check()
  await expect(count).toContainText(String(before - 1))
  await page.getByTestId('parent-home').click()
  await enterParent(page)
  await openTab(page, 'questions')
  await page.getByTestId('q-line-select').selectOption('hankyu-kyoto')
  await page.getByTestId('q-station-select').selectOption('hankyu-kyoto.oyamazaki')
  await expect(page.getByTestId('hide-ja.opposite.01')).toBeChecked()
  await expect(count).toContainText(String(before - 1))
})

test('学習状況に 遊んだ駅の ★と 回数が出る', async ({ page }) => {
  await page.getByTestId('line-jr-kyoto').click()
  await page.getByTestId('station-jr-kyoto.osaka').click()
  await page.getByTestId('depart-button').click()
  for (let i = 0; i < 5; i++) {
    if (await page.getByTestId('choice-0').isVisible()) await page.getByTestId('choice-0').click()
    else {
      await page.getByTestId('numpad-1').click()
      await page.getByTestId('numpad-ok').click()
    }
    await page.getByTestId('next-button').click()
  }
  await page.getByTestId('home-button').click()
  await enterParent(page)
  await expect(page.getByTestId('status-jr-kyoto.osaka')).toContainText('1回')
})

test('にがては 3 回 答えるまで 出ない', async ({ page }) => {
  await enterParent(page)
  await openTab(page, 'weak')
  await expect(page.getByText('まだ ありません')).toBeVisible()
  await expect(page.getByTestId('weak-row')).toHaveCount(0)
})

// ---- 特別路線の管理 ----

const LINE_ID = 'custom-test0001'

/** 答えが「1」の かずの もんだい n 問の 特別路線 */
function customSave(count: number) {
  return {
    version: 1,
    stars: {},
    attempts: [],
    stats: {},
    hiddenQuestionIds: [],
    customLines: [{ lineId: LINE_ID, name: 'おうち線', color: '#E4007F', solver: 'child', stationNames: ['こうえん'] }],
    customQuestions: Array.from({ length: count }, (_, i) => ({
      id: `custom-q-test000${i}`,
      type: 'number_input',
      text: `いちは いくつ？ ${i}`,
      answer: 1,
      lineId: LINE_ID,
      createdAt: `2026-12-11T00:0${i}:00Z`,
    })),
    unlockedUpTo: {},
    selectedTrainId: 'futsu',
    settings: { questionsPerStation: 5, autoSpeak: false, sound: false },
  }
}

async function seedAndStart(page: Page, save: object) {
  await page.addInitScript((json) => localStorage.setItem('manabi.v1', json), JSON.stringify(save))
  await page.reload()
  await page.getByTestId('start-button').click()
}

test('路線の 名前と 色を 変えると ホームの ボタンが 変わる', async ({ page }) => {
  await seedAndStart(page, customSave(5))
  await enterParent(page)
  await openTab(page, 'custom')
  await page.getByTestId(`custom-name-${LINE_ID}`).fill('でんしゃ線')
  await page.getByTestId(`custom-color-${LINE_ID}-2`).click()
  await page.getByTestId('parent-home').click()
  const button = page.getByTestId(`custom-line-${LINE_ID}`)
  await expect(button).toContainText('でんしゃ線')
  await expect(button.locator('span').first()).toHaveCSS('background-color', 'rgb(143, 195, 31)')
})

test('問題を 直すと 遊ぶときに 直した文が出る', async ({ page }) => {
  await seedAndStart(page, customSave(5))
  await enterParent(page)
  await openTab(page, 'custom')
  await page.getByTestId('custom-q-edit-custom-q-test0000').click()
  await page.getByTestId('edit-text').fill('なおした もんだい')
  await page.getByTestId('edit-speak').fill('なおした もんだい だよ')
  await page.getByTestId('edit-save').click()
  await expect(page.getByTestId('edit-text')).toHaveCount(0)
  await page.getByTestId('parent-home').click()
  await page.getByTestId(`custom-line-${LINE_ID}`).click()
  await page.getByTestId(`station-${LINE_ID}.1`).click()
  await page.getByTestId('depart-button').click()
  const seen: string[] = []
  for (let i = 0; i < 5; i++) {
    seen.push((await page.getByTestId('question-text').textContent()) ?? '')
    await page.getByTestId('numpad-1').click()
    await page.getByTestId('numpad-ok').click()
    await page.getByTestId('next-button').click()
  }
  expect(seen).toContain('なおした もんだい')
})

test('問題を 直すとき 答えが 空なら 保存できない', async ({ page }) => {
  await seedAndStart(page, customSave(5))
  await enterParent(page)
  await openTab(page, 'custom')
  await page.getByTestId('custom-q-edit-custom-q-test0000').click()
  await page.getByTestId('edit-answer').fill('')
  await expect(page.getByTestId('edit-save')).toBeDisabled()
})

test('問題を 消すと 駅が なくなる', async ({ page }) => {
  await seedAndStart(page, customSave(5))
  await enterParent(page)
  await openTab(page, 'custom')
  await page.getByTestId('custom-q-delete-custom-q-test0002').click()
  await expect(page.getByText('5 問に足りない 最後の駅は なくなります')).toBeVisible()
  await page.getByTestId('confirm-yes').click()
  await expect(page.getByTestId('custom-q-edit-custom-q-test0002')).toHaveCount(0)
  await page.getByTestId('parent-home').click()
  await page.getByTestId(`custom-line-${LINE_ID}`).click()
  await expect(page.getByTestId(`station-${LINE_ID}.1`)).toHaveCount(0)
})

test('路線を 消すときに いいえ なら 残る', async ({ page }) => {
  await seedAndStart(page, customSave(5))
  await enterParent(page)
  await openTab(page, 'custom')
  await page.getByTestId(`custom-line-delete-${LINE_ID}`).click()
  await page.getByTestId('confirm-no').click()
  await page.getByTestId('parent-home').click()
  await expect(page.getByTestId(`custom-line-${LINE_ID}`)).toBeVisible()
})

test('路線を 消すときに はい なら ホームから 消える', async ({ page }) => {
  await seedAndStart(page, customSave(5))
  await enterParent(page)
  await openTab(page, 'custom')
  await page.getByTestId(`custom-line-delete-${LINE_ID}`).click()
  await page.getByTestId('confirm-yes').click()
  await expect(page.getByTestId('go-make')).toBeVisible()
  await page.getByTestId('parent-home').click()
  await expect(page.getByTestId(`custom-line-${LINE_ID}`)).toHaveCount(0)
})

// ---- 設定・バックアップ ----

function starSave() {
  return { ...customSave(0), customLines: [], stars: { 'jr-kyoto.osaka': 3 } }
}

async function noShareSheet(page: Page) {
  await page.addInitScript(() => Object.defineProperty(navigator, 'canShare', { value: undefined, configurable: true }))
}

test('出題数を 3 に すると 駅の問題が 3 問', async ({ page }) => {
  await enterParent(page)
  await openTab(page, 'settings')
  await page.getByTestId('qps-3').click()
  await page.getByTestId('parent-home').click()
  await page.getByTestId('line-jr-kyoto').click()
  await page.getByTestId('station-jr-kyoto.osaka').click()
  await page.getByTestId('depart-button').click()
  for (let i = 0; i < 3; i++) {
    if (await page.getByTestId('choice-0').isVisible()) await page.getByTestId('choice-0').click()
    else {
      await page.getByTestId('numpad-1').click()
      await page.getByTestId('numpad-ok').click()
    }
    await page.getByTestId('next-button').click()
  }
  await expect(page.getByTestId('result-stars')).toBeVisible()
})

test('書き出して リセットして 読み込むと 元に戻る', async ({ page }) => {
  await noShareSheet(page)
  await seedAndStart(page, starSave())
  await expect(page.getByLabel('ほし 3こ')).toBeVisible()
  await enterParent(page)
  await openTab(page, 'settings')
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByTestId('export-button').click()])
  expect(download.suggestedFilename()).toMatch(/^manabi_backup_\d{8}\.json$/)
  const file = await download.path()

  await page.getByTestId('reset-button').click()
  await page.getByTestId('reset-confirm-1').click()
  await page.getByTestId('reset-confirm-2').click()
  await page.getByTestId('parent-home').click()
  await expect(page.getByLabel('ほし 0こ')).toBeVisible()

  await enterParent(page)
  await openTab(page, 'settings')
  await page.getByTestId('import-input').setInputFiles(file)
  await page.getByTestId('import-confirm').click()
  await expect(page.getByLabel('ほし 3こ')).toBeVisible()
})

test('こわれた ファイルを 読み込んでも データは 変わらない', async ({ page }) => {
  await seedAndStart(page, starSave())
  await enterParent(page)
  await openTab(page, 'settings')
  await page.getByTestId('import-input').setInputFiles({ name: 'broken.json', mimeType: 'application/json', buffer: Buffer.from('{') })
  await expect(page.getByTestId('import-error')).toBeVisible()
  await expect(page.getByTestId('import-confirm')).toHaveCount(0)
  await page.getByTestId('parent-home').click()
  await expect(page.getByLabel('ほし 3こ')).toBeVisible()
})

test('リセットの 2 回目で やめると 何も 変わらない', async ({ page }) => {
  await seedAndStart(page, starSave())
  await enterParent(page)
  await openTab(page, 'settings')
  await page.getByTestId('reset-button').click()
  await page.getByTestId('reset-confirm-1').click()
  await page.getByTestId('reset-cancel').click()
  await expect(page.getByTestId('reset-confirm-2')).toHaveCount(0)
  await page.getByTestId('parent-home').click()
  await expect(page.getByLabel('ほし 3こ')).toBeVisible()
})

import { expect, test, type Page } from '@playwright/test'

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

async function seed(page: Page, save: object) {
  await page.addInitScript((json) => localStorage.setItem('manabi.v1', json), JSON.stringify(save))
}

async function openStation(page: Page, lineId: string, stationId: string) {
  await page.getByTestId('start-button').click()
  await page.getByTestId(`line-${lineId}`).click()
  await page.getByTestId(`station-${stationId}`).click()
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
})

test('起動からJR京都線の大阪駅を5問とけてリザルトが出る', async ({ page }) => {
  await page.reload()
  await openStation(page, 'jr-kyoto', 'jr-kyoto.osaka')
  await page.getByTestId('depart-button').click()
  for (let i = 0; i < 5; i++) {
    await page.getByTestId('choice-0').click()
    await page.getByTestId('next-button').click()
  }
  await expect(page.getByTestId('result-stars')).toBeVisible()
})

test('最初は新大阪に鍵がかかっている', async ({ page }) => {
  await page.reload()
  await page.getByTestId('start-button').click()
  await page.getByTestId('line-jr-kyoto').click()
  await expect(page.getByTestId('station-jr-kyoto.shin-osaka')).toContainText('🔒')
  await expect(page.getByTestId('station-jr-kyoto.osaka')).not.toContainText('🔒')
})

test('★があれば次の駅が開く', async ({ page }) => {
  await seed(page, baseSave({ stars: { 'jr-kyoto.osaka': 2 } }))
  await page.reload()
  await page.getByTestId('start-button').click()
  await page.getByTestId('line-jr-kyoto').click()
  await expect(page.getByTestId('station-jr-kyoto.shin-osaka')).not.toContainText('🔒')
  await expect(page.getByTestId('station-jr-kyoto.higashi-yodogawa')).toContainText('🔒')
})

test('問題を ぜんぶ「出さない」にした駅は じゅんび ちゅう', async ({ page }) => {
  const hidden = Array.from({ length: 21 }, (_, i) => `ja.opposite.${String(i + 1).padStart(2, '0')}`)
  await seed(page, baseSave({ unlockedUpTo: { 'hankyu-kyoto': 17 }, hiddenQuestionIds: hidden }))
  await page.reload()
  await openStation(page, 'hankyu-kyoto', 'hankyu-kyoto.oyamazaki')
  await expect(page.getByText('じゅんび ちゅう')).toBeVisible()
  await expect(page.getByTestId('depart-button')).toHaveCount(0)
})

test('クイズ途中で再読み込みしても★は変わらない', async ({ page }) => {
  await page.reload()
  await openStation(page, 'jr-kyoto', 'jr-kyoto.osaka')
  await page.getByTestId('depart-button').click()
  for (let i = 0; i < 2; i++) {
    await page.getByTestId('choice-0').click()
    await page.getByTestId('next-button').click()
  }
  await page.reload()
  await expect(page.getByTestId('start-button')).toBeVisible()
  const stars = await page.evaluate(() => JSON.parse(localStorage.getItem('manabi.v1') ?? '{}').stars)
  expect(stars).toEqual({})
})

test('テンキーで答えられる', async ({ page }) => {
  await seed(page, baseSave({ unlockedUpTo: { 'jr-kyoto': 6 } }))
  await page.reload()
  await openStation(page, 'jr-kyoto', 'jr-kyoto.senrioka')
  await page.getByTestId('depart-button').click()
  await expect(page.getByTestId('numpad-ok')).toBeDisabled()
  await page.getByTestId('numpad-1').click()
  await page.getByTestId('numpad-ok').click()
  await expect(page.getByTestId('feedback')).toBeVisible()
  await expect(page.getByTestId('numpad-1')).toBeDisabled()
})

test('ちょうせん駅（京都）を遊べる', async ({ page }) => {
  await seed(page, baseSave({ unlockedUpTo: { 'jr-kyoto': 17 } }))
  await page.reload()
  await openStation(page, 'jr-kyoto', 'jr-kyoto.kyoto')
  await page.getByTestId('depart-button').click()
  for (let i = 0; i < 5; i++) {
    if (await page.getByTestId('choice-0').isVisible()) {
      await page.getByTestId('choice-0').click()
    } else {
      await page.getByTestId('numpad-1').click()
      await page.getByTestId('numpad-ok').click()
    }
    await page.getByTestId('next-button').click()
  }
  await expect(page.getByTestId('result-stars')).toBeVisible()
})

test('ぶんしょうもんだいが表示される', async ({ page }) => {
  await seed(page, baseSave({ unlockedUpTo: { 'jr-kyoto': 13 } }))
  await page.reload()
  await openStation(page, 'jr-kyoto', 'jr-kyoto.nagaokakyo')
  await page.getByTestId('depart-button').click()
  const text = await page.getByTestId('question-text').innerText()
  expect(text.length).toBeGreaterThanOrEqual(10)
  expect(text).toMatch(/でんしゃ|えき|しょうぼう|はしご|しんかんせん|のぞみ|はやぶさ|きゅうきゅう|ショベルカー/)
})

async function playFive(page: Page) {
  for (let i = 0; i < 5; i++) {
    if (await page.getByTestId('choice-0').isVisible()) {
      await page.getByTestId('choice-0').click()
    } else {
      await page.getByTestId('numpad-1').click()
      await page.getByTestId('numpad-ok').click()
    }
    await page.getByTestId('next-button').click()
  }
  await expect(page.getByTestId('result-stars')).toBeVisible()
}

test('阪急 大阪梅田で大きな ひらがなが出る', async ({ page }) => {
  await page.reload()
  await openStation(page, 'hankyu-kyoto', 'hankyu-kyoto.osaka-umeda')
  await page.getByTestId('depart-button').click()
  await expect(page.getByTestId('question-display')).toHaveText(/^[\u3041-\u309F]$/)
  await playFive(page)
})

test('正雀（小1かんじ）を遊べる', async ({ page }) => {
  await seed(page, baseSave({ unlockedUpTo: { 'hankyu-kyoto': 8 } }))
  await page.reload()
  await openStation(page, 'hankyu-kyoto', 'hankyu-kyoto.shojaku')
  await page.getByTestId('depart-button').click()
  await playFive(page)
})

test('京都河原町（こくごミックス）を遊べる', async ({ page }) => {
  await seed(page, baseSave({ unlockedUpTo: { 'hankyu-kyoto': 28 } }))
  await page.reload()
  await openStation(page, 'hankyu-kyoto', 'hankyu-kyoto.kyoto-kawaramachi')
  await page.getByTestId('depart-button').click()
  await playFive(page)
})

/** 県の中の点を探して そこを押す（外接矩形の真ん中が 海や となりの県のことがあるため） */
async function tapPref(page: Page, prefId: string) {
  // 次の問題へ進んだ直後は 地図が大きさを合わせ直すので、2 フレーム待って 形が落ち着いてから 点を決める
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))))
  const pt = await page.evaluate((id) => {
    const path = document.querySelector(`[data-pref="${id}"]`) as SVGPathElement
    const svg = path.ownerSVGElement!
    const b = path.getBBox()
    const ctm = path.getScreenCTM()!
    for (let i = 1; i < 12; i++)
      for (let j = 1; j < 12; j++) {
        const p = svg.createSVGPoint()
        p.x = b.x + (b.width * i) / 12
        p.y = b.y + (b.height * j) / 12
        if (!path.isPointInFill(p)) continue
        const s = p.matrixTransform(ctm)
        // まわり ±3px も同じ県のときだけ使う（境目ぎりぎりを押さない）
        const inside = [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]].every(([dx, dy]) => document.elementFromPoint(s.x + dx, s.y + dy) === path)
        if (inside) return { x: s.x, y: s.y }
      }
    return null
  }, prefId)
  if (!pt) throw new Error(`no tappable point in ${prefId}`)
  await page.mouse.click(pt.x, pt.y)
}

async function mapTarget(page: Page) {
  return (await page.getByTestId('japan-map').getAttribute('data-target'))!
}

test('大阪空港で 地方をタップすると せいかい', async ({ page }) => {
  await page.reload()
  await openStation(page, 'osaka-monorail', 'osaka-monorail.osaka-airport')
  await page.getByTestId('depart-button').click()
  const target = await mapTarget(page)
  const pref = await page.locator(`[data-region="${target}"]`).first().getAttribute('data-pref')
  await tapPref(page, pref!)
  await expect(page.getByTestId('feedback')).toContainText('せいかい')
})

test('ちがう県を押すと ざんねん、答えたあとは 地図を押しても変わらない', async ({ page }) => {
  await page.reload()
  await openStation(page, 'osaka-monorail', 'osaka-monorail.osaka-airport')
  await page.getByTestId('depart-button').click()
  const target = await mapTarget(page)
  const wrong = await page.locator(`[data-pref]:not([data-region="${target}"])`).first().getAttribute('data-pref')
  await tapPref(page, wrong!)
  await expect(page.getByTestId('feedback')).toContainText('ざんねん')
  const right = await page.locator(`[data-region="${target}"]`).first().getAttribute('data-pref')
  await tapPref(page, right!)
  await expect(page.getByTestId('feedback')).toContainText('ざんねん')
})

test('南摂津の かげ あてを 5 問', async ({ page }) => {
  await seed(page, baseSave({ unlockedUpTo: { 'osaka-monorail': 12 } }))
  await page.reload()
  await openStation(page, 'osaka-monorail', 'osaka-monorail.minami-settsu')
  await page.getByTestId('depart-button').click()
  await expect(page.getByTestId('shape-view')).toBeVisible()
  await playFive(page)
})

test('答えたあとは選択肢を押せない', async ({ page }) => {
  await page.reload()
  await openStation(page, 'jr-kyoto', 'jr-kyoto.osaka')
  await page.getByTestId('depart-button').click()
  await page.getByTestId('choice-0').click()
  await expect(page.getByTestId('choice-1')).toBeDisabled()
})

test('集めた車を えらぶと 進み具合バーを 走る', async ({ page }) => {
  await seed(page, baseSave({ stars: { 'osaka-monorail.hotarugaike': 1 } }))
  await page.reload()
  await page.getByTestId('start-button').click()
  await page.getByTestId('collection-button').click()
  await page.getByTestId('collect-vehicle-fire').click()
  await expect(page.getByTestId('collect-vehicle-fire')).toContainText('のってる')
  await page.getByTestId('home-button').click()
  await page.getByTestId('line-jr-kyoto').click()
  await page.getByTestId('station-jr-kyoto.osaka').click()
  await page.getByTestId('depart-button').click()
  await expect(page.getByTestId('runner')).toHaveAttribute('data-runner', 'vehicle-fire')
})

test('まだの電車は えらべない', async ({ page }) => {
  await page.reload()
  await page.getByTestId('start-button').click()
  await page.getByTestId('collection-button').click()
  await expect(page.getByTestId('collect-kaisoku')).toBeDisabled()
  await expect(page.getByTestId('collect-kaisoku')).toContainText('ほし 10こで なかまに なるよ')
  await expect(page.getByTestId('collect-vehicle-fire')).toContainText('ほたるがいけ・ばんぱくきねんこうえんで ほしを とると')
})

/** 蛍池（地図の駅）を 全問正解する */
async function clearHotarugaike(page: Page) {
  await openStation(page, 'osaka-monorail', 'osaka-monorail.hotarugaike')
  await page.getByTestId('depart-button').click()
  for (let i = 0; i < 5; i++) {
    await tapPref(page, await mapTarget(page))
    await expect(page.getByTestId('feedback')).toContainText('せいかい')
    await page.getByTestId('next-button').click()
  }
  await expect(page.getByTestId('result-stars')).toBeVisible()
}

test('蛍池を クリアすると しょうぼうしゃが なかまに なる、駅に スタンプ', async ({ page }) => {
  await seed(page, baseSave({ unlockedUpTo: { 'osaka-monorail': 2 } }))
  await page.reload()
  await clearHotarugaike(page)
  await expect(page.getByTestId('unlock-card')).toContainText('しょうぼうしゃ')
  await page.getByTestId('unlock-ride').click()
  await expect(page.getByTestId('unlock-card')).toHaveCount(0)
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('manabi.v1')!).selectedTrainId)).toBe('vehicle-fire')
  await page.getByTestId('next-station-button').click()
  await expect(page.getByTestId('stamp-osaka-monorail.hotarugaike')).toBeVisible()
})

test('★が 10 に とどくと かいそく・しょうぼうしゃ・きょうと の順に出る', async ({ page }) => {
  const stars = { 'jr-kyoto.osaka': 3, 'jr-kyoto.shin-osaka': 3, 'jr-kyoto.higashi-yodogawa': 3 }
  await seed(page, baseSave({ stars, unlockedUpTo: { 'osaka-monorail': 2 } }))
  await page.reload()
  await clearHotarugaike(page)
  for (const word of ['かいそく', 'しょうぼうしゃ', 'きょうと']) {
    await expect(page.getByTestId('unlock-card')).toContainText(word)
    await page.getByTestId('unlock-next').click()
  }
  await expect(page.getByTestId('unlock-card')).toHaveCount(0)
})

import { expect, test, type Page } from '@playwright/test'

const save = (autoSpeak: boolean) => ({
  version: 1, stars: {}, attempts: [], stats: {}, hiddenQuestionIds: [], customLines: [], customQuestions: [],
  unlockedUpTo: {}, selectedTrainId: 'futsu', settings: { questionsPerStation: 5, autoSpeak, sound: false },
})

/** にせの speechSynthesis：読んだ文を window.__spoken に ためる（音量 0 の解禁用は数えない） */
async function setup(page: Page, autoSpeak: boolean) {
  await page.addInitScript((json) => {
    localStorage.setItem('manabi.v1', json)
    const w = window as unknown as { __spoken: string[] }
    w.__spoken = []
    class U {
      lang = ''
      rate = 1
      volume = 1
      voice = null
      text: string
      constructor(t: string) {
        this.text = t
      }
    }
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: U, configurable: true, writable: true })
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: { cancel() {}, getVoices: () => [], speak: (u: U) => u.volume !== 0 && w.__spoken.push(u.text) },
    })
  }, JSON.stringify(save(autoSpeak)))
  await page.goto('/')
  await page.getByTestId('start-button').click()
  await page.getByTestId('line-jr-kyoto').click()
  await page.getByTestId('station-jr-kyoto.osaka').click()
  await page.getByTestId('depart-button').click()
}

const spoken = (page: Page) => page.evaluate(() => (window as unknown as { __spoken: string[] }).__spoken)
/** 画面の問題の数字（読み上げでは「+」が「たす」になるので 数字で比べる） */
const numbersShown = async (page: Page) => (await page.getByTestId('question-text').textContent())!.match(/\d+/g)!
const lastSpokenNumbers = async (page: Page) => (await spoken(page)).at(-1)?.match(/\d+/g) ?? null

test('よみあげ ON なら 問題が出たときに 読む', async ({ page }) => {
  await setup(page, true)
  const nums = await numbersShown(page)
  await expect.poll(() => lastSpokenNumbers(page)).toEqual(nums)
})

test('よみあげ OFF でも 🔊 で読む', async ({ page }) => {
  await setup(page, false)
  await page.waitForTimeout(300)
  expect(await spoken(page)).toEqual([])
  await page.getByTestId('speak-button').click()
  await expect.poll(() => lastSpokenNumbers(page)).toEqual(await numbersShown(page))
})

test('こたえると 解説を読む', async ({ page }) => {
  await setup(page, true)
  if (await page.getByTestId('choice-0').isVisible()) await page.getByTestId('choice-0').click()
  else {
    await page.getByTestId('numpad-1').click()
    await page.getByTestId('numpad-ok').click()
  }
  await expect.poll(async () => (await spoken(page)).at(-1)).toMatch(/^(せいかい！|ざんねん。)/)
})

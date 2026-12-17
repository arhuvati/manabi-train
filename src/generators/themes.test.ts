// 好きな ものの 話（第9段階）：テーマの 選び方と、計算だけの 駅の 話
import { describe, expect, test } from 'vitest'
import { createRng } from '../domain/random'
import { hasBareKanji, isValidRuby, rubyPlain } from '../domain/ruby'
import type { GeneratorRule } from '../domain/types'
import { generateQuestion } from './index'
import { pickTheme, themeWords, THEME_WEIGHTS } from './themes'

const SEEDS = 900
const nums = (text: string) => (rubyPlain(text).match(/\d+/g) ?? []).map(Number)
const answerOf = (q: { type: string; answer: unknown }) => Number(q.answer)

// JR京都線の ルールに themed を つけた もの（大阪・高槻・島本・山崎）
const add: GeneratorRule = { kind: 'add', a: [1, 9], b: [1, 9], sumMax: 10, carry: 'any', input: 'choice', themed: true }
const sub: GeneratorRule = { kind: 'sub', a: [10, 99], b: [1, 99], borrow: 'required', input: 'number', themed: true }
const missing: GeneratorRule = { kind: 'missing', max: 20, themed: true }
const sequence: GeneratorRule = { kind: 'sequence', steps: [1, 2, 5, 10], startMax: 20, themed: true }

describe('テーマの 選び方', () => {
  test('pickTheme は 6 つ すべてを 出し、train は ほかの 約 2 倍', () => {
    const rng = createRng(1)
    const count: Record<string, number> = {}
    for (let i = 0; i < 6000; i++) {
      const t = pickTheme(rng)
      count[t] = (count[t] ?? 0) + 1
    }
    expect(Object.keys(count).sort()).toEqual(Object.keys(THEME_WEIGHTS).sort())
    const ratio = count.train / count.dino
    expect(ratio).toBeGreaterThan(1.5)
    expect(ratio).toBeLessThan(2.6)
  })
})

describe('計算だけの 駅の 話', () => {
  test('themed の add・sub は 3 問に 1 問くらい 話に なり、theme が つく', () => {
    for (const rule of [add, sub]) {
      let themed = 0
      for (let seed = 1; seed <= SEEDS; seed++) if (generateQuestion(rule, createRng(seed), 'x').theme) themed++
      expect(themed / SEEDS).toBeGreaterThan(0.25)
      expect(themed / SEEDS).toBeLessThan(0.42)
      const plain = { ...rule, themed: undefined }
      for (let seed = 1; seed <= 100; seed++) expect(generateQuestion(plain, createRng(seed), 'x').theme).toBeUndefined()
    }
  })

  test('話の 中の 数から 計算しなおすと 答えに なる', () => {
    for (let seed = 1; seed <= SEEDS; seed++) {
      for (const rule of [add, sub, missing]) {
        const g = generateQuestion(rule, createRng(seed), 'x')
        if (!g.theme) continue
        const q = g.question
        const n = nums(q.text)
        const ans = answerOf(q as { type: string; answer: unknown })
        if (rule.kind === 'add') expect(n[0] + n[1], q.text).toBe(ans)
        else if (rule.kind === 'sub') expect(n[0] - n[1], q.text).toBe(ans)
        else if (q.text.includes('{全部|ぜんぶ}で')) expect(n[1] - n[0], q.text).toBe(ans)
        else if (q.text.includes('はじめは')) expect(n[0] + n[1], q.text).toBe(ans)
        else expect(n[0] - n[1], q.text).toBe(ans)
      }
    }
  })

  test('かずの ならびも 話に なる（答えは 同じ）', () => {
    let themed = 0
    for (let seed = 1; seed <= 300; seed++) {
      const g = generateQuestion(sequence, createRng(seed), 'x')
      if (!g.theme) continue
      themed++
      expect(g.question.text).toContain('□')
      expect(g.templateId).toBe('sequence')
    }
    expect(themed).toBeGreaterThan(50)
  })

  test('大きい 数では、ありえない 話（駅に 新幹線が 94 本 など）に しない', () => {
    // 2 けたの 駅（高槻：くりさがりの ある ひきざん、千里丘：2 けた＋1 けた）
    const big: GeneratorRule[] = [
      sub,
      { kind: 'add', a: [10, 98], b: [1, 9], sumMax: 99, carry: 'none', input: 'number', themed: true },
    ]
    const SMALL_ONLY = ['{止|と}まって いるよ', '{消防署|しょうぼうしょ}', 'バットが']
    let themed = 0
    for (let seed = 1; seed <= SEEDS; seed++) {
      for (const rule of big) {
        const g = generateQuestion(rule, createRng(seed), 'x')
        if (!g.theme) continue
        themed++
        const q = g.question
        const all = [...nums(q.text), answerOf(q as { type: string; answer: unknown })]
        for (const phrase of SMALL_ONLY) {
          if (q.text.includes(phrase)) expect(Math.max(...all), q.text).toBeLessThanOrEqual(12)
        }
      }
    }
    // 大きい 数でも 話の 割合は 3 問に 1 問くらいの まま
    expect(themed / (SEEDS * big.length)).toBeGreaterThan(0.25)
  })

  test('読み上げの 文には 絵文字を 入れない（iPad が 絵文字の 名前を 読むため）', () => {
    for (let seed = 1; seed <= 300; seed++) {
      for (const rule of [add, sub, missing, sequence]) {
        const g = generateQuestion(rule, createRng(seed), 'x')
        if (!g.theme) continue
        expect(themeWords[g.theme].some((w) => g.question.text.startsWith(w.emoji))).toBe(true)
        expect(g.question.speakText ?? '', g.question.text).not.toMatch(/\p{Extended_Pictographic}/u)
      }
    }
  })

  test('話の 問題も templateId と 答え方は 今と 同じ', () => {
    for (let seed = 1; seed <= 300; seed++) {
      expect(generateQuestion(add, createRng(seed), 'x').templateId).toBe('add')
      expect(generateQuestion(add, createRng(seed), 'x').question.type).toBe('choice')
      expect(generateQuestion(sub, createRng(seed), 'x').question.type).toBe('number_input')
      expect(generateQuestion(missing, createRng(seed), 'x').templateId).toBe('missing')
    }
  })

  test('話の 文は ふりがなが 正しく、{人|にん} を 使わない', () => {
    for (const w of Object.values(themeWords).flat()) {
      const texts = [w.ask, w.askGain, w.askLose, w.seqLabel, w.have(null), w.gain(null), w.lose(null)]
      for (let n = 1; n <= 99; n++) texts.push(w.have(n), w.gain(n), w.lose(n), w.count(n))
      for (const t of texts) {
        expect(isValidRuby(t) && !hasBareKanji(t), t).toBe(true)
        expect(t).not.toContain('{人|にん}')
      }
    }
    for (let seed = 1; seed <= 300; seed++) {
      for (const rule of [add, sub, missing, sequence]) {
        const q = generateQuestion(rule, createRng(seed), 'x').question
        expect(isValidRuby(q.text) && !hasBareKanji(q.text), q.text).toBe(true)
      }
    }
  })
})

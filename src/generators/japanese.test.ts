import { describe, expect, test } from 'vitest'
import { kanaRows } from '../data/kana'
import { createRng } from '../domain/random'
import type { ChoiceQuestion, GeneratorRule } from '../domain/types'
import { generateQuestion } from './index'

function choiceOf(rule: GeneratorRule, seed: number): { q: ChoiceQuestion; templateId: string } {
  const g = generateQuestion(rule, createRng(seed), 'x')
  if (g.question.type !== 'choice') throw new Error('not choice')
  return { q: g.question, templateId: g.templateId }
}

/** 読み上げ文を ことば に分ける（1 文字のよみが「かんじ」の中に見つかっても答えを言ったことにはしない） */
const words = (s: string) => s.split(/[\s「」、。？！]+/).filter(Boolean)

function expectFourChoices(q: ChoiceQuestion) {
  expect(q.choices).toHaveLength(4)
  expect(new Set(q.choices).size).toBe(4)
  expect(q.choices.filter((c) => c === q.answer)).toHaveLength(1)
}

describe('kana-to-katakana', () => {
  const kataOf = new Map(kanaRows.map((r) => [r.hira, r.kata]))

  test('display の kata が answer', () => {
    for (const set of ['basic', 'extended'] as const) {
      for (let seed = 1; seed <= 200; seed++) {
        const { q, templateId } = choiceOf({ kind: 'kana-to-katakana', set }, seed)
        expectFourChoices(q)
        expect(q.answer).toBe(kataOf.get(q.display!))
        expect(templateId).toBe(`kana:${q.display}`)
      }
    }
  })

  test('basic のルールは basic の行だけ', () => {
    const basicKata = new Set(kanaRows.filter((r) => r.set === 'basic').map((r) => r.kata))
    for (let seed = 1; seed <= 200; seed++) {
      const { q } = choiceOf({ kind: 'kana-to-katakana', set: 'basic' }, seed)
      for (const c of q.choices) expect(basicKata.has(c)).toBe(true)
    }
  })

  test('extended の誤答は答えと同じ文字数', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const { q } = choiceOf({ kind: 'kana-to-katakana', set: 'extended' }, seed)
      for (const c of q.choices) expect(c.length, q.choices.join()).toBe(q.answer.length)
    }
  })

  test('シ の問題には ツ が選択肢に入る', () => {
    let seen = 0
    for (let seed = 1; seed <= 3000 && seen < 50; seed++) {
      const { q } = choiceOf({ kind: 'kana-to-katakana', set: 'basic' }, seed)
      if (q.answer !== 'シ') continue
      seen++
      expect(q.choices).toContain('ツ')
    }
    expect(seen).toBeGreaterThan(10)
  })
})

describe('katakana-word', () => {
  test('rule の categories の語だけ、2 方向とも出る', async () => {
    const { katakanaWords } = await import('../data/words')
    const dino = katakanaWords.filter((w) => w.category === 'dino')
    const ok = new Set([...dino.map((w) => w.kata), ...dino.map((w) => w.hira)])
    const kinds = new Set<string>()
    for (let seed = 1; seed <= 200; seed++) {
      const { q, templateId } = choiceOf({ kind: 'katakana-word', categories: ['dino'] }, seed)
      expectFourChoices(q)
      for (const c of [...q.choices, q.display!]) expect(ok.has(c), c).toBe(true)
      kinds.add(templateId.split(':')[2])
    }
    expect(kinds).toEqual(new Set(['read', 'write']))
  })

  test('よむ の speakText は答えを含まない', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const { q, templateId } = choiceOf({ kind: 'katakana-word', categories: ['vehicle', 'food'] }, seed)
      if (templateId.endsWith(':read')) expect(words(q.speakText!)).not.toContain(q.answer)
    }
  })
})

describe('kanji-reading', () => {
  const groups = ['g1-kazu', 'g1-shizen', 'g1-karada', 'g1-hito', 'g1-youbi', 'g1-iro', 'g1-gakkou', 'g1-nokori', 'g2-shizen', 'g2-hito', 'g2-gakkou', 'g2-machi']

  test('誤答は問われた字のどのよみとも一致しない／よみ→字 の誤答の字は そのよみを持たない', async () => {
    const { kanjiRows } = await import('../data/kanji')
    const byChar = new Map(kanjiRows.map((r) => [r.char, r]))
    for (const group of groups) {
      const kinds = new Set<string>()
      for (let seed = 1; seed <= 300; seed++) {
        const { q, templateId } = choiceOf({ kind: 'kanji-reading', group }, seed)
        expectFourChoices(q)
        if (templateId.endsWith(':read')) {
          kinds.add('read')
          const row = byChar.get(q.display!)!
          expect(row.group).toBe(group)
          expect(q.answer).toBe(row.readings[0])
          for (const c of q.choices) if (c !== q.answer) expect(row.readings, `${group} ${q.display} ${c}`).not.toContain(c)
        } else {
          kinds.add('write')
          const y = /「(.+)」/.exec(q.text)![1]
          expect(byChar.get(q.answer)!.readings[0]).toBe(y)
          for (const c of q.choices) {
            expect(byChar.get(c)!.group).toBe(group)
            if (c !== q.answer) expect(byChar.get(c)!.readings, `${group} ${y} ${c}`).not.toContain(y)
          }
        }
      }
      expect(kinds, group).toEqual(new Set(['read', 'write']))
    }
  })

  test('字→よみ の speakText は display も答えも含まない、解説がある', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const { q, templateId } = choiceOf({ kind: 'kanji-reading', group: 'g1-youbi' }, seed)
      expect(q.explanation).toBeTruthy()
      if (!templateId.endsWith(':read')) continue
      expect(q.speakText).toBeTruthy()
      expect(q.speakText).not.toContain(q.display)
      expect(words(q.speakText!)).not.toContain(q.answer)
    }
  })
})

describe('kanji-word', () => {
  test('categories の語だけ、2 方向、よむ の speakText は答えを言わない', async () => {
    const { kanjiWords } = await import('../data/words')
    const play = kanjiWords.filter((w) => w.category === 'play')
    const ok = new Set([...play.map((w) => w.word), ...play.map((w) => w.reading)])
    const kinds = new Set<string>()
    for (let seed = 1; seed <= 200; seed++) {
      const { q, templateId } = choiceOf({ kind: 'kanji-word', categories: ['play'] }, seed)
      expectFourChoices(q)
      for (const c of q.choices) expect(ok.has(c), c).toBe(true)
      const dir = templateId.split(':')[2]
      kinds.add(dir)
      if (dir === 'read') {
        expect(ok.has(q.display!)).toBe(true)
        expect(words(q.speakText!)).not.toContain(q.answer)
        expect(q.speakText).not.toContain(q.display)
      }
    }
    expect(kinds).toEqual(new Set(['read', 'write']))
  })
})

test('れい の ことばが字そのものなら 解説に れい を出さない', async () => {
  const { kanjiRows } = await import('../data/kanji')
  const plain = new Set(kanjiRows.filter((r) => r.example === r.char).map((r) => r.char))
  expect(plain.size).toBeGreaterThan(0)
  for (let seed = 1; seed <= 300; seed++) {
    const { q } = choiceOf({ kind: 'kanji-reading', group: 'g2-machi' }, seed)
    const ch = /「(.)」は/.exec(q.explanation!)![1]
    if (plain.has(ch)) expect(q.explanation).not.toContain('れい')
    else expect(q.explanation).toContain('れい')
  }
})

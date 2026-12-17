import { describe, expect, test } from 'vitest'
import { createRng } from '../domain/random'
import { generateQuestion } from './index'
import { generateStory } from './story'
import { hasBareKanji, isValidRuby, rubyReading } from '../domain/ruby'
import { storyTextsBefore } from './storyBefore.fixture'
import { hiki, hon, storyTemplates } from './storyTemplates'

describe('storyTemplates', () => {
  test('テンプレート ID がちがう', () => {
    const ids = storyTemplates.map((t) => t.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  test.each(['train', 'work', 'soccer', 'baseball', 'dino', 'bug', 'shop', 'compare'])('タグ %s のテンプレートが 3 つ以上', (tag) => {
    expect(storyTemplates.filter((t) => t.tags.includes(tag)).length).toBeGreaterThanOrEqual(3)
  })

  test.each(storyTemplates.map((t) => [t.id, t] as const))('%s は 500 回で答えが 0〜99 の整数、文に変な値がない', (_id, t) => {
    const rng = createRng(31)
    for (let i = 0; i < 500; i++) {
      const { text, speakText, answer } = t.make(rng)
      expect(Number.isInteger(answer)).toBe(true)
      expect(answer).toBeGreaterThanOrEqual(0)
      expect(answer).toBeLessThanOrEqual(99)
      for (const s of [text, speakText ?? '']) expect(s).not.toMatch(/undefined|NaN|-\d/)
    }
  })

  test('設計書の例文が入っている', () => {
    const sample = (id: string) => storyTemplates.find((t) => t.id === id)!.make(createRng(1)).text
    expect(rubyReading(sample('story.train.1'))).toMatch(/でんしゃに \d+にん のっています。えきで \d+にん おりて、\d+にん のりました。いま なんにん？/)
    expect(rubyReading(sample('story.bug.1'))).toMatch(/カブトムシの あしは 6ぽん/)
    expect(sample('story.dino.1')).toMatch(/ティラノサウルス/)
  })
})

describe('generateStory', () => {
  test('generateStory はタグに合うテンプレートだけを使う', () => {
    const rng = createRng(32)
    const shopIds = new Set(storyTemplates.filter((t) => t.tags.includes('shop')).map((t) => t.id))
    for (let i = 0; i < 200; i++) {
      const g = generateStory({ kind: 'story', tags: ['shop'] }, rng, 'x')
      expect(shopIds.has(g.templateId)).toBe(true)
    }
  })

  test('choice のテンプレートは 4 択で正解を含む', () => {
    const rng = createRng(33)
    for (let i = 0; i < 200; i++) {
      const g = generateQuestion({ kind: 'story', tags: ['train', 'soccer', 'baseball', 'dino', 'bug', 'shop', 'compare'] }, rng, 'y')
      const q = g.question
      if (q.type === 'choice') {
        expect(q.choices).toHaveLength(4)
        expect(q.choices).toContain(q.answer)
      } else {
        expect(q.type).toBe('number_input')
      }
    }
  })
})

describe('ふりがな（第6.5段階）', () => {
  test('文章題は ぜんぶ ふりがな つき、読みは 前と おなじ', () => {
    for (const t of storyTemplates) {
      const rng = createRng(7)
      for (let i = 0; i < 20; i++) {
        const { text, speakText } = t.make(rng)
        expect(isValidRuby(text) && !hasBareKanji(text), text).toBe(true)
        // 前と くらべるのは 第6.5段階より 前から ある 文章題だけ（第9段階で 足した ものは 表に ない）
        if (storyTextsBefore[t.id]) expect(rubyReading(text).replace(/\s/g, ''), t.id).toBe(storyTextsBefore[t.id][i].replace(/\s/g, ''))
        if (speakText) expect(speakText).not.toMatch(/[{}|]/)
      }
    }
  })

  test('助数詞の 読みは 数で かわる', () => {
    expect(hon(3)).toBe('3{本|ぼん}')
    expect(hon(6)).toBe('6{本|ぽん}')
    expect(hon(2)).toBe('2{本|ほん}')
    expect(hiki(3)).toBe('3{匹|びき}')
    expect(hiki(1)).toBe('1{匹|ぴき}')
  })
})

describe('好きな ものの 文章題（第9段階）', () => {
  const NEW_IDS = [
    'story.train.4', 'story.train.5', 'story.train.6', 'story.train.7', 'story.train.8',
    'story.work.4', 'story.work.5', 'story.soccer.4', 'story.soccer.5', 'story.baseball.4',
    'story.baseball.5', 'story.dino.4', 'story.dino.5', 'story.bug.4', 'story.bug.5',
  ]
  const byId = (id: string) => storyTemplates.find((t) => t.id === id)

  test('新しい 文章題が ある', () => {
    for (const id of NEW_IDS) expect(byId(id), id).toBeDefined()
    expect(byId('story.train.8')!.tags).toEqual(['train', 'compare'])
  })

  test('文章題は テーマを 返す', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const t = generateStory({ kind: 'story', tags: ['train'] }, createRng(seed), 'x')
      expect(t.theme).toBe('train')
      const s = generateStory({ kind: 'story', tags: ['shop'] }, createRng(seed), 'x')
      expect(s.theme).toBeUndefined()
    }
  })

  test('のぞみ・はやぶさ＋こまちの 両数', () => {
    for (let seed = 1; seed <= 50; seed++) {
      const four = byId('story.train.4')!.make(createRng(seed))
      const a = Number(rubyReading(four.text).match(/(\d+)りょうめ/)![1])
      expect(four.text).toContain('16{両|りょう}')
      expect(four.answer).toBe(16 - a)
      expect(byId('story.train.5')!.make(createRng(seed)).answer).toBe(17)
    }
  })
})

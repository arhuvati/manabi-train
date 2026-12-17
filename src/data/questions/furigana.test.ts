import { describe, expect, test } from 'vitest'
import { hasBareKanji, isValidRuby, rubyReading } from '../../domain/ruby'
import { fixedBefore } from './fixedBefore.fixture'
import { nakamaQuestions, oppositeQuestions } from './japanese'
import { shinkansenQuestions } from './shinkansen'

const ok = (s: string) => isValidRuby(s) && !hasBareKanji(s)
const read = (s: string) => rubyReading(s).replace(/\s/g, '')

describe('ふりがな（第6.5段階）', () => {
  test.each([
    ['新幹線クイズ', shinkansenQuestions],
    ['はんたい', oppositeQuestions],
    ['なかま', nakamaQuestions],
  ] as const)('%s は ぜんぶ ふりがな つき、読みと ID は 前と おなじ', (_name, qs) => {
    for (const q of qs) {
      const before = fixedBefore[q.id]
      expect(ok(q.text), q.text).toBe(true)
      expect(q.text, '漢字まじりに なっている').toMatch(/\{[^}]+\|/)
      expect(ok(q.explanation ?? ''), q.explanation).toBe(true)
      if (q.type === 'choice') for (const c of q.choices) expect(ok(c), c).toBe(true)
      // 前と くらべるのは 第6.5段階より 前から ある 問題だけ（第9段階で 末尾に 足した 問題は 表に ない）
      if (!before) continue
      expect(read(q.text), q.id).toBe(before.text.replace(/\s/g, ''))
      expect(ok(q.explanation ?? ''), q.explanation).toBe(true)
      expect(read(q.explanation ?? ''), q.id).toBe(before.explanation.replace(/\s/g, ''))
      expect(q.speakText ?? '').not.toMatch(/[{}|]/)
      if (q.type === 'choice') {
        for (const c of q.choices) expect(ok(c), c).toBe(true)
        expect(q.choices).toContain(q.answer)
        expect(q.choices.map(read)).toEqual(before.choices.map((c) => c.replace(/\s/g, '')))
        expect(read(q.display ?? '')).toBe(before.display.replace(/\s/g, ''))
        expect(ok(q.display ?? ''), q.display).toBe(true)
      }
    }
  })

  test('前から ある 問題は 1 つも なくなって いない', () => {
    const ids = new Set([...shinkansenQuestions, ...oppositeQuestions, ...nakamaQuestions].map((q) => q.id))
    for (const id of Object.keys(fixedBefore)) expect(ids.has(id), id).toBe(true)
  })
})

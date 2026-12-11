// 第6.5段階：組みこみの問題は 漢字に ふりがな（{漢字|よみ}）。こくごの 字の 問題だけは 読みを答えさせるので つけない
import { describe, expect, test } from 'vitest'
import { availableCount, buildQuiz, type QuizContext } from '../domain/quiz'
import { createRng } from '../domain/random'
import { hasBareKanji, isValidRuby } from '../domain/ruby'
import { createInitialSave } from '../domain/save'
import type { GeneratorRule, Station } from '../domain/types'
import { generateQuestion } from '../generators'
import { builtInLines } from './areas/kansai'
import { fixedQuestions } from './questions'

const save = createInitialSave()
save.unlockedUpTo = Object.fromEntries(builtInLines.map((l) => [l.lineId, l.stations.length]))
const ctx = (seed: number): QuizContext => ({ save, rng: createRng(seed), questions: fixedQuestions, lines: builtInLines, totalStars: 100 })

const CHARACTER_KINDS = new Set(['kana-to-katakana', 'katakana-word', 'kanji-reading', 'kanji-word'])
const stations = builtInLines.flatMap((l) => l.stations)
const byId = new Map(stations.map((s) => [s.stationId, s]))
const isCharacterStation = (s: Station) => s.source.kind === 'generator' && s.source.rules.some((r) => CHARACTER_KINDS.has(r.kind))
const ok = (s: string) => isValidRuby(s) && !hasBareKanji(s)

describe('ふりがな（第6.5段階）', () => {
  test('どの駅の 問題も ふりがなが そろっている', () => {
    for (const station of stations.filter((s) => availableCount(s, ctx(0)) > 0)) {
      for (let seed = 1; seed <= 30; seed++) {
        for (const { question: q, sourceStationId } of buildQuiz(station, ctx(seed))) {
          if (isCharacterStation(byId.get(sourceStationId)!)) continue
          const texts = [q.text, q.explanation ?? '']
          if (q.type === 'map_tap') texts.push(q.successText ?? '')
          if (q.type === 'choice' || q.type === 'shape_choice') texts.push(...q.choices)
          if (q.type === 'choice') texts.push(q.display ?? '')
          for (const t of texts) expect(ok(t), `${station.stationId} ${q.id}: ${t}`).toBe(true)
        }
      }
    }
  })

  test('こくごの 字の 問題には ふりがなが 入らない', () => {
    const rules = stations.flatMap((s) => (s.source.kind === 'generator' ? s.source.rules : [])).filter((r): r is GeneratorRule => CHARACTER_KINDS.has(r.kind))
    expect(rules.length).toBeGreaterThanOrEqual(4)
    for (const rule of rules) {
      const rng = createRng(5)
      for (let i = 0; i < 50; i++) {
        const q = generateQuestion(rule, rng, 'x').question
        const parts = [q.text, q.type === 'choice' ? q.display ?? '' : '', ...(q.type === 'choice' ? [...q.choices, q.answer] : [])]
        for (const p of parts) expect(p, rule.kind).not.toMatch(/[{}|]/)
      }
    }
  })
})

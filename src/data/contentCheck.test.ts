// 問題データの自動検査。路線や問題を足したら、ここが全駅を回して壊れていないか確かめる
import { describe, expect, test } from 'vitest'
import { availableCount, buildQuiz, resolveMixedCandidates, type QuizContext } from '../domain/quiz'
import { createRng } from '../domain/random'
import { createInitialSave } from '../domain/save'
import { builtInLines } from './areas/kansai'
import { prefById, prefectures, regions } from './prefectures'
import { fixedQuestions } from './questions'
import { hasBareKanji, rubyReading } from '../domain/ruby'

const save = createInitialSave()
save.unlockedUpTo = Object.fromEntries(builtInLines.map((l) => [l.lineId, l.stations.length]))
const ctx = (seed: number): QuizContext => ({ save, rng: createRng(seed), questions: fixedQuestions, lines: builtInLines, totalStars: 0 })

const KANJI = /[\u4E00-\u9FFF]/
const KATAKANA = /^[\u30A0-\u30FF]+$/
const words = (s: string) => s.split(/[\s「」、。？！]+/).filter(Boolean)

const MAP_TARGETS = new Set<string>([...prefectures.map((p) => p.prefId), ...regions.map((r) => r.regionId)])

const playable = builtInLines.flatMap((l) => l.stations).filter((s) => availableCount(s, ctx(0)) > 0)

describe('問題データの検査', () => {
  test('しんかんせんの駅は 5 問 作れる、むずかしめの駅は 後ろ半分だけ', () => {
    const sk = builtInLines.find((l) => l.lineId === 'shinkansen')!
    const c = (seed: number): QuizContext => ({ ...ctx(seed), totalStars: 100 })
    for (const st of sk.stations) expect(buildQuiz(st, c(1)), st.stationId).toHaveLength(5)
    const jrFirst = builtInLines.find((l) => l.lineId === 'jr-kyoto')!.stations[0].stationId
    const ids = (id: string) => resolveMixedCandidates(sk.stations.find((s) => s.stationId === id)!, c(1)).map((s) => s.stationId)
    expect(ids('shinkansen.shin-kobe')).not.toContain(jrFirst)
    expect(ids('shinkansen.kyoto')).toContain(jrFirst)
  })

  test('計算だけの 駅は themed が ついている（第9段階）', () => {
    const jr = builtInLines.find((l) => l.lineId === 'jr-kyoto')!
    const ids = ['osaka', 'shin-osaka', 'higashi-yodogawa', 'suita', 'senrioka', 'ibaraki', 'jr-sojiji', 'settsu-tonda', 'takatsuki', 'shimamoto', 'yamazaki']
    for (const id of ids) {
      const st = jr.stations.find((s) => s.stationId === `jr-kyoto.${id}`)!
      expect(st.source.kind, id).toBe('generator')
      if (st.source.kind !== 'generator') continue
      for (const r of st.source.rules) expect('themed' in r && r.themed, id).toBe(true)
    }
  })

  test.each(['jr-kyoto', 'hankyu-kyoto', 'osaka-monorail'])('%s の全駅に問題がある', (lineId) => {
    const line = builtInLines.find((l) => l.lineId === lineId)!
    for (const s of line.stations) expect(availableCount(s, ctx(0)), s.stationId).toBeGreaterThan(0)
  })

  test.each(playable.map((s) => [s.stationId, s] as const))('%s は seed 1〜300 で正しい問題を出す', (_id, station) => {
    for (let seed = 1; seed <= 300; seed++) {
      const items = buildQuiz(station, ctx(seed))
      expect(items.length).toBeGreaterThan(0)
      for (const { question: q } of items) {
        const texts = [q.text, 'speakText' in q ? (q.speakText ?? '') : '', 'explanation' in q ? (q.explanation ?? '') : '']
        for (const t of texts) expect(t, q.id).not.toMatch(/undefined|NaN/)
        if (q.type === 'choice' || q.type === 'shape_choice') {
          expect(q.choices, q.text).toHaveLength(4)
          expect(new Set(q.choices).size, q.text).toBe(4)
          expect(q.choices, q.text).toContain(q.answer)
        }
        if (q.type === 'choice') {
          // ふりがなの ない かんじが見える問題は読み上げ文が要る（ふりがな つきは 読みを読む）。かんじ・カタカナを読ませる問題は、読み上げで答えを言わない
          if ([q.text, q.display ?? '', ...q.choices].some((t) => hasBareKanji(t))) expect(q.speakText, q.id).toBeTruthy()
          if (q.display && (KANJI.test(q.display) || KATAKANA.test(q.display))) {
            expect(q.speakText, q.id).not.toContain(q.display)
            expect(words(q.speakText ?? ''), q.id).not.toContain(q.answer)
          }
        }
        if (q.type === 'map_tap') {
          expect(MAP_TARGETS.has(q.target), q.id).toBe(true)
          if (q.zoomTo) expect(MAP_TARGETS.has(q.zoomTo), q.id).toBe(true)
          expect(q.explanation, q.id).toBeTruthy()
        }
        if (q.type === 'shape_choice') {
          expect(prefById(q.shapeOf)?.kana, q.id).toBe(rubyReading(q.answer))
          expect(q.explanation, q.id).toBeTruthy()
        }
        if (q.type === 'number_input') {
          expect(Number.isInteger(q.answer), q.text).toBe(true)
          expect(q.answer, q.text).toBeGreaterThanOrEqual(0)
        }
      }
    }
  })
})

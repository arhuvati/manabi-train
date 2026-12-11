import { describe, expect, test } from 'vitest'
import { builtInLines } from '../data/areas/kansai'
import { allLines, allQuestions, draftToQuestion } from './customLines'
import { checkPasscode, makePasscode, parseStatKey, questionRows, questionToDraft, rate, statusRows, templateExamples, weakList } from './parent'
import { createRng } from './random'
import { createInitialSave } from './save'
import type { CustomQuestion, SaveData, Station } from './types'

function station(lineId: string, id: string): Station {
  const st = builtInLines.find((l) => l.lineId === lineId)!.stations.find((x) => x.stationId === `${lineId}.${id}`)
  if (!st) throw new Error(id)
  return st
}

describe('パスコード', () => {
  test('makePasscode は 6〜9', () => {
    const seen = new Set<number>()
    for (let seed = 1; seed <= 200; seed++) {
      const { a, b } = makePasscode(createRng(seed))
      for (const n of [a, b]) {
        expect(Number.isInteger(n)).toBe(true)
        expect(n).toBeGreaterThanOrEqual(6)
        expect(n).toBeLessThanOrEqual(9)
        seen.add(n)
      }
    }
    expect(seen.has(6)).toBe(true)
    expect(seen.has(9)).toBe(true)
  })

  test('checkPasscode は かけ算の答えだけ true', () => {
    const p = { a: 7, b: 8 }
    expect(checkPasscode(p, '56')).toBe(true)
    expect(checkPasscode(p, '57')).toBe(false)
    expect(checkPasscode(p, '')).toBe(false)
    expect(checkPasscode(p, '56a')).toBe(false)
  })
})

describe('表の計算', () => {
  test('rate は 答えが 0 回なら null', () => {
    expect(rate(undefined)).toBeNull()
    expect(rate({ correct: 0, wrong: 0 })).toBeNull()
    expect(rate({ correct: 4, wrong: 1 })).toBe(0.8)
  })

  test('statusRows は ★・回数・正答率・開いているか を出す', () => {
    const save: SaveData = {
      ...createInitialSave(),
      stars: { 'jr-kyoto.osaka': 2 },
      stationStats: { 'jr-kyoto.osaka': { plays: 3, correct: 4, wrong: 1 } },
      customLines: [{ lineId: 'custom-a', name: 'A線', color: '#E4007F', solver: 'child', stationNames: [] }],
    }
    const rows = statusRows(save, allLines(save))
    const jr = rows.find((r) => r.lineId === 'jr-kyoto')!
    expect(jr.stations[0]).toMatchObject({ stationId: 'jr-kyoto.osaka', stars: 2, plays: 3, rate: 0.8, unlocked: true })
    expect(jr.stations[1]).toMatchObject({ stars: 0, plays: 0, rate: null, unlocked: true })
    expect(jr.stations[2].unlocked).toBe(false)
    expect(rows.some((r) => r.lineId === 'custom-a' && r.name === 'A線')).toBe(true)
  })

  test('parseStatKey は 固定問題と 自動の問題を 分ける', () => {
    expect(parseStatKey('ja.opposite.01')).toEqual({ kind: 'question', id: 'ja.opposite.01' })
    expect(parseStatKey('gen:osaka-monorail.minami-settsu:shape:pref-08')).toEqual({
      kind: 'gen',
      stationId: 'osaka-monorail.minami-settsu',
      templateId: 'shape:pref-08',
    })
  })

  test('templateExamples は 種類ごとに 1 つ', () => {
    const ex = templateExamples(station('jr-kyoto', 'nagaokakyo'))
    const ids = ex.map((e) => e.templateId)
    expect(ids).toContain('story.train.1')
    expect(new Set(ids).size).toBe(ids.length)
  })

  test('weakList は 3 回以上を まちがいの多い順に 並べる', () => {
    const save: SaveData = {
      ...createInitialSave(),
      stats: {
        'ja.opposite.01': { correct: 1, wrong: 3 },
        'ja.opposite.02': { correct: 2, wrong: 2 },
        'ja.opposite.03': { correct: 0, wrong: 2 },
        'gen:jr-kyoto.nagaokakyo:story.train.1': { correct: 2, wrong: 1 },
      },
    }
    const list = weakList(save, allLines(save), allQuestions(save))
    expect(list.map((w) => w.statKey)).toEqual(['ja.opposite.01', 'ja.opposite.02', 'gen:jr-kyoto.nagaokakyo:story.train.1'])
    expect(list[0].rate).toBe(0.25) // 正答率（まちがい 3/4）
    expect(list[0].label).toContain('反対の 言葉は どれ？')
    expect(list[0].label).toContain('「')
    expect(list[0].hideableId).toBe('ja.opposite.01')
    expect(list[0].stationName).toBe('大山崎')
    const gen = list[2]
    expect(gen.hideableId).toBeUndefined()
    expect(gen.stationName).toBe('長岡京')
    expect(gen.label).not.toContain('{')
    expect(gen.label).not.toBe('story.train.1')
  })

  test('weakList は limit で 切る', () => {
    const stats = Object.fromEntries(Array.from({ length: 5 }, (_, i) => [`ja.opposite.0${i + 1}`, { correct: 0, wrong: 3 }]))
    const save: SaveData = { ...createInitialSave(), stats }
    expect(weakList(save, allLines(save), allQuestions(save), 2)).toHaveLength(2)
  })

  test('questionRows は 出さない を数えない', () => {
    const st = station('hankyu-kyoto', 'oyamazaki')
    if (st.source.kind !== 'list') throw new Error('list')
    const [h1, h2] = st.source.questionIds
    const save: SaveData = { ...createInitialSave(), hiddenQuestionIds: [h1, h2] }
    const r = questionRows(st, save, allQuestions(save))
    expect(r.rows).toHaveLength(st.source.questionIds.length)
    expect(r.available).toBe(st.source.questionIds.length - 2)
    expect(r.rows.filter((x) => x.hidden).map((x) => x.id)).toEqual([h1, h2])
    expect(r.rows[0].text).not.toContain('{')
    expect(r.rows[0].answer).not.toBe('')
  })

  test.each<CustomQuestion>([
    { id: 'custom-q-1', type: 'choice', text: 'どれ？', choices: ['あ', 'い', 'う'], answer: 'あ', explanation: 'そうだよ', lineId: 'custom-a', createdAt: '2026-12-10T00:00:00Z' },
    { id: 'custom-q-2', type: 'number_input', text: 'いくつ？', answer: 12, lineId: 'custom-a', createdAt: '2026-12-10T00:00:00Z' },
  ])('questionToDraft は draftToQuestion で 元に もどる（%#）', (q) => {
    expect(draftToQuestion(questionToDraft(q), q.id, q.lineId, q.createdAt)).toEqual(q)
  })
})

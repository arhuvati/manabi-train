import { describe, expect, test } from 'vitest'
import {
  BROKEN_KEY,
  MAX_ATTEMPTS,
  SAVE_KEY,
  createInitialSave,
  loadSave,
  parseSave,
  recordAnswer,
  recordStationResult,
  writeSave,
  type KeyValueStorage,
} from './save'

function memoryStorage(): KeyValueStorage & { map: Map<string, string> } {
  const map = new Map<string, string>()
  return {
    map,
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  }
}

/** 自作の 選択問題を 1 つ 持つ セーブ（読み込みの 検査用） */
function withQuestion(q: { choices: string[]; answer: string }) {
  const line = { lineId: 'c1', name: 'おうち線', color: '#f97316', solver: 'child', stationNames: ['こうえん'] }
  const question = { id: 'q1', type: 'choice', text: 'もんだい', lineId: 'c1', createdAt: '2026-12-10T00:00:00Z', ...q }
  return { ...createInitialSave(), customLines: [line], customQuestions: [question] }
}

describe('save', () => {
  test('parseSave は 正しい 自作の 選択問題を 受けとる', () => {
    expect(parseSave(withQuestion({ choices: ['あ', 'い'], answer: 'あ' }))).not.toBeNull()
  })

  test('createInitialSave は設計書どおりの初期値', () => {
    expect(createInitialSave()).toEqual({
      version: 1,
      stars: {},
      attempts: [],
      stats: {},
      hiddenQuestionIds: [],
      customLines: [],
      customQuestions: [],
      unlockedUpTo: {},
      selectedTrainId: 'futsu',
      settings: { questionsPerStation: 5, autoSpeak: true, sound: true },
      stationStats: {},
    })
  })

  test('parseSave は正しいデータをそのまま返す', () => {
    const s = createInitialSave()
    s.stars = { 'jr-kyoto.osaka': 3 }
    s.unlockedUpTo = { 'jr-kyoto': 4 }
    s.attempts = [{ at: '2026-12-10T00:00:00Z', stationId: 'x', statKey: 'q', correct: true, practice: false }]
    s.stats = { q: { correct: 1, wrong: 0 } }
    expect(parseSave(JSON.parse(JSON.stringify(s)))).toEqual(s)
  })

  test.each([
    ['null', null],
    ['文字列', 'abc'],
    ['空オブジェクト', {}],
    ['version 99', { ...createInitialSave(), version: 99 }],
    ['stars が配列', { ...createInitialSave(), stars: [] }],
    ['★が 4', { ...createInitialSave(), stars: { a: 4 } }],
    ['questionsPerStation 4', { ...createInitialSave(), settings: { questionsPerStation: 4, autoSpeak: true, sound: true } }],
    ['答えが 選択肢に ない 問題', withQuestion({ choices: ['あ', 'い'], answer: 'う' })],
    ['選択肢が 1 つの 問題', withQuestion({ choices: ['あ'], answer: 'あ' })],
  ])('parseSave は不正なデータ（%s）に null', (_name, raw) => {
    expect(parseSave(raw)).toBeNull()
  })

  test('loadSave は空なら初期値', () => {
    expect(loadSave(memoryStorage())).toEqual(createInitialSave())
  })

  test('loadSave は壊れた JSON を退避して初期値', () => {
    const st = memoryStorage()
    st.setItem(SAVE_KEY, '{broken')
    expect(loadSave(st)).toEqual(createInitialSave())
    expect(st.getItem(BROKEN_KEY)).toBe('{broken')
  })

  test('writeSave は保存先が例外を投げても false を返して落ちない', () => {
    const throwing: KeyValueStorage = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError')
      },
      removeItem: () => {},
    }
    expect(writeSave(throwing, createInitialSave())).toBe(false)
  })

  test('writeSave のあと loadSave で同じものが読める', () => {
    const st = memoryStorage()
    const s = recordStationResult(createInitialSave(), 'a.1', 2)
    expect(writeSave(st, s)).toBe(true)
    expect(loadSave(st)).toEqual(s)
  })

  test('recordAnswer は stats を数え attempts を 500 件に保つ', () => {
    let s = createInitialSave()
    for (let i = 0; i < MAX_ATTEMPTS + 1; i++) {
      s = recordAnswer(s, { at: String(i), stationId: 'a.1', statKey: 'k', correct: i % 2 === 0, practice: false })
    }
    expect(s.attempts).toHaveLength(500)
    expect(s.attempts[0].at).toBe('1')
    expect(s.stats.k).toEqual({ correct: 251, wrong: 250 })
  })

  test('recordAnswer は元のデータを変えない', () => {
    const s = createInitialSave()
    recordAnswer(s, { at: '0', stationId: 'a.1', statKey: 'k', correct: true, practice: false })
    expect(s.attempts).toHaveLength(0)
    expect(s.stats).toEqual({})
  })

  test('recordStationResult は★を下げない', () => {
    const s = recordStationResult(createInitialSave(), 'a.1', 3)
    expect(recordStationResult(s, 'a.1', 1).stars['a.1']).toBe(3)
    expect(recordStationResult(createInitialSave(), 'a.1', 1).stars['a.1']).toBe(1)
  })

  test('stationStats の ない 古いセーブも 読める', () => {
    const st = memoryStorage()
    const old: Record<string, unknown> = { ...createInitialSave(), stars: { 'a.1': 2 } }
    delete old.stationStats
    st.setItem(SAVE_KEY, JSON.stringify(old))
    const loaded = loadSave(st)
    expect(loaded.stationStats).toEqual({})
    expect(loaded.stars).toEqual({ 'a.1': 2 })
    expect(st.getItem(BROKEN_KEY)).toBeNull()
  })

  test('stationStats が 変な形なら 読めない', () => {
    expect(parseSave({ ...createInitialSave(), stationStats: { 'a.b': { plays: -1, correct: 0, wrong: 0 } } })).toBeNull()
    expect(parseSave({ ...createInitialSave(), stationStats: [] })).toBeNull()
  })

  test('本番の 答えと 終わりだけ 駅ごとに 数える', () => {
    let s = createInitialSave()
    s = recordAnswer(s, { at: '0', stationId: 'a.1', statKey: 'k', correct: true, practice: false })
    s = recordAnswer(s, { at: '1', stationId: 'a.1', statKey: 'k', correct: false, practice: false })
    s = recordAnswer(s, { at: '2', stationId: 'a.1', statKey: 'k', correct: true, practice: true })
    expect(s.stationStats['a.1']).toEqual({ plays: 0, correct: 1, wrong: 1 })
    s = recordStationResult(s, 'a.1', 2)
    expect(s.stationStats['a.1']).toEqual({ plays: 1, correct: 1, wrong: 1 })
  })
})

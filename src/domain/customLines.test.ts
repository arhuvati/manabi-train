import { describe, expect, test } from 'vitest'
import {
  allLines,
  allQuestions,
  buildCustomLines,
  draftToQuestion,
  makeId,
  questionsUntilNextStation,
  validateDraft,
  type Draft,
} from './customLines'
import { buildQuiz } from './quiz'
import { createRng } from './random'
import { totalStars } from './stars'
import { createInitialSaveForTest } from './testFixtures'
import type { CustomLine, CustomQuestion, SaveData } from './types'

const LINE: CustomLine = { lineId: 'custom-abc', name: 'おうち線', color: '#E4007F', solver: 'child', stationNames: [] }

function q(i: number, lineId = 'custom-abc', minute = i): CustomQuestion {
  return {
    id: `custom-q-${String(i).padStart(8, '0')}`,
    type: 'choice',
    text: `もんだい ${i}`,
    choices: ['あ', 'い'],
    answer: 'あ',
    lineId,
    createdAt: new Date(Date.UTC(2026, 11, 11, 0, minute)).toISOString(),
  }
}

function saveWith(count: number, line: Partial<CustomLine> = {}): SaveData {
  return {
    ...createInitialSaveForTest(),
    customLines: [{ ...LINE, ...line }],
    customQuestions: Array.from({ length: count }, (_, i) => q(i + 1)),
  }
}

describe('特別路線の駅', () => {
  test('問題 5 問ごとに 駅が 1 つ できる', () => {
    expect(buildCustomLines(saveWith(4))[0].stations).toHaveLength(0)
    const one = buildCustomLines(saveWith(5))[0]
    expect(one.kind).toBe('custom')
    expect(one.solver).toBe('child')
    expect(one.stations).toHaveLength(1)
    expect(one.stations[0].stationId).toBe('custom-abc.1')
    expect(one.stations[0].source).toEqual({ kind: 'list', questionIds: [1, 2, 3, 4, 5].map((i) => q(i).id) })
    expect(buildCustomLines(saveWith(12))[0].stations).toHaveLength(2)
  })

  test('駅には createdAt の順で 入る', () => {
    const save = saveWith(0)
    save.customQuestions = [q(6, undefined, 1), q(1, undefined, 10), q(2, undefined, 2), q(3, undefined, 3), q(4, undefined, 4), q(5, undefined, 5)]
    const st = buildCustomLines(save)[0].stations[0]
    expect(st.source).toEqual({ kind: 'list', questionIds: [q(6).id, q(2).id, q(3).id, q(4).id, q(5).id] })
  })

  test('駅の名前が なければ えき n', () => {
    const names = buildCustomLines(saveWith(15, { stationNames: ['こうえん', '  '] }))[0].stations.map((s) => s.name)
    expect(names).toEqual(['こうえん', 'えき 2', 'えき 3'])
    expect(buildCustomLines(saveWith(5, { stationNames: ['あ', 'い', 'う'] }))[0].stations).toHaveLength(1)
  })

  test('路線が ない 問題は 駅に ならない', () => {
    const save: SaveData = {
      ...createInitialSaveForTest(),
      customQuestions: Array.from({ length: 5 }, (_, i) => q(i + 1, 'custom-gone')),
    }
    expect(buildCustomLines(save)).toEqual([])
    expect(allQuestions(save)[q(1).id]).toBeDefined()
  })

  test('questionsUntilNextStation', () => {
    expect(questionsUntilNextStation(saveWith(0), 'custom-abc')).toBe(5)
    expect(questionsUntilNextStation(saveWith(3), 'custom-abc')).toBe(2)
    expect(questionsUntilNextStation(saveWith(5), 'custom-abc')).toBe(5)
  })

  test('allQuestions は 特別路線の問題を lineId・createdAt なしで 持つ', () => {
    const got = allQuestions(saveWith(1))[q(1).id]
    expect(got).toEqual({ id: q(1).id, type: 'choice', text: 'もんだい 1', choices: ['あ', 'い'], answer: 'あ' })
  })

  test('おとなが とく線の★は 合計に 入らない', () => {
    const adult = { ...saveWith(5, { solver: 'adult' }), stars: { 'custom-abc.1': 3 as const } }
    expect(totalStars(adult, allLines(adult))).toBe(0)
    const child = { ...saveWith(5), stars: { 'custom-abc.1': 3 as const } }
    expect(totalStars(child, allLines(child))).toBe(3)
  })

  test('出題数 7 でも 特別路線の駅は 5 問', () => {
    const save = saveWith(5)
    save.settings = { ...save.settings, questionsPerStation: 7 }
    const lines = allLines(save)
    const station = lines.find((l) => l.lineId === 'custom-abc')!.stations[0]
    const items = buildQuiz(station, { save, rng: createRng(1), questions: allQuestions(save), lines, totalStars: 0 })
    expect(items).toHaveLength(5)
  })
})

describe('もんだいの したがき', () => {
  const choice = (over: Partial<Extract<Draft, { kind: 'choice' }>> = {}): Draft => ({
    kind: 'choice', text: 'どれ？', answer: 'りんご', wrongs: ['みかん', '', ''], explanation: '', ...over,
  })
  const number = (answer: string): Draft => ({ kind: 'number', text: 'いくつ？', answer, explanation: '' })

  test('validateDraft は 足りない ところを 返す', () => {
    expect(validateDraft(choice())).toEqual([])
    expect(validateDraft(choice({ text: '  ' }))).toEqual(['text'])
    expect(validateDraft(choice({ answer: ' ' }))).toEqual(['answer'])
    expect(validateDraft(choice({ wrongs: ['', ' ', ''] }))).toEqual(['wrongs'])
    expect(validateDraft(choice({ wrongs: [' りんご', '', ''] }))).toEqual(['same'])
    expect(validateDraft(choice({ wrongs: ['みかん', 'みかん ', ''] }))).toEqual(['same'])
    expect(validateDraft(number('abc'))).toEqual(['answer'])
    expect(validateDraft(number('1000'))).toEqual(['answer'])
    expect(validateDraft(number(''))).toEqual(['answer'])
    expect(validateDraft(number('007'))).toEqual([])
  })

  test('draftToQuestion', () => {
    const c = draftToQuestion(choice({ answer: ' りんご ', wrongs: ['いぬ', '', 'ねこ'], explanation: ' あかい ' }), 'custom-q-1', 'custom-abc', 'T')
    expect(c).toEqual({
      id: 'custom-q-1', type: 'choice', text: 'どれ？', choices: ['りんご', 'いぬ', 'ねこ'], answer: 'りんご',
      explanation: 'あかい', lineId: 'custom-abc', createdAt: 'T',
    })
    const n = draftToQuestion(number('007'), 'custom-q-2', 'custom-abc', 'T')
    expect(n).toEqual({ id: 'custom-q-2', type: 'number_input', text: 'いくつ？', answer: 7, lineId: 'custom-abc', createdAt: 'T' })
    expect('explanation' in n).toBe(false)
  })

  test('makeId は prefix と 8 文字', () => {
    expect(makeId('custom-')).toMatch(/^custom-[0-9a-z]{8}$/)
    expect(makeId('custom-q-')).toMatch(/^custom-q-[0-9a-z]{8}$/)
    expect(makeId('custom-', () => 0.5)).toBe(makeId('custom-', () => 0.5))
  })
})

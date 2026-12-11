import { describe, expect, test } from 'vitest'
import { createInitialSave, recordStationResult } from '../domain/save'
import type { QuizItem } from '../domain/types'
import { initialState, reducer, type AppState } from './reducer'

const items: QuizItem[] = [
  { question: { id: 'q1', type: 'choice', text: '1', choices: ['a', 'b', 'c', 'd'], answer: 'a' }, statKey: 'k1', sourceStationId: 'l.1' },
  { question: { id: 'q2', type: 'number_input', text: '2', answer: 7 }, statKey: 'k2', sourceStationId: 'l.1' },
]
const AT = '2026-12-10T00:00:00Z'

function inQuiz(practice = false, save = createInitialSave()): AppState {
  return reducer(initialState(save), { type: 'startQuiz', lineId: 'l', stationId: 'l.1', items, practice })
}
function play(state: AppState, answers: string[]): AppState {
  let s = state
  for (const a of answers) {
    s = reducer(s, { type: 'answer', given: a, at: AT })
    s = reducer(s, { type: 'next' })
  }
  return s
}

describe('reducer', () => {
  test('最初は起動画面、start でホームへ', () => {
    const s0 = initialState(createInitialSave())
    expect(s0.screen).toEqual({ name: 'start' })
    expect(reducer(s0, { type: 'start' }).screen).toEqual({ name: 'home' })
  })

  test('openLine で路線画面へ、goHome でホームへ', () => {
    const s = reducer(initialState(createInitialSave()), { type: 'openLine', lineId: 'jr-kyoto' })
    expect(s.screen).toEqual({ name: 'line', lineId: 'jr-kyoto' })
    expect(reducer(s, { type: 'goHome' }).screen).toEqual({ name: 'home' })
  })

  test('openLine に focusStationId を渡すと画面に残る', () => {
    const s = reducer(initialState(createInitialSave()), { type: 'openLine', lineId: 'jr-kyoto', focusStationId: 'jr-kyoto.suita' })
    expect(s.screen).toEqual({ name: 'line', lineId: 'jr-kyoto', focusStationId: 'jr-kyoto.suita' })
  })

  test('startQuiz でクイズ画面へ・index 0', () => {
    const s = inQuiz()
    expect(s.screen).toEqual({ name: 'quiz' })
    expect(s.session).toMatchObject({ lineId: 'l', stationId: 'l.1', index: 0, answers: [], practice: false })
    expect(s.result).toBeNull()
  })

  test('answer は正誤を記録し stats を増やす', () => {
    const s = reducer(inQuiz(), { type: 'answer', given: 'b', at: AT })
    expect(s.session!.answers).toEqual([{ given: 'b', correct: false }])
    expect(s.save.stats.k1).toEqual({ correct: 0, wrong: 1 })
    expect(s.save.attempts).toEqual([{ at: AT, stationId: 'l.1', statKey: 'k1', correct: false, practice: false }])
  })

  test('answer は同じ問題に 2 回目が来ても無視する', () => {
    let s = reducer(inQuiz(), { type: 'answer', given: 'a', at: AT })
    s = reducer(s, { type: 'answer', given: 'a', at: AT })
    expect(s.session!.answers).toHaveLength(1)
    expect(s.save.attempts).toHaveLength(1)
    expect(s.save.stats.k1).toEqual({ correct: 1, wrong: 0 })
  })

  test('答える前の next は無視する', () => {
    const s = reducer(inQuiz(), { type: 'next' })
    expect(s.session!.index).toBe(0)
    expect(s.screen).toEqual({ name: 'quiz' })
  })

  test('最後の next でリザルトへ・★を記録', () => {
    const s = play(inQuiz(), ['a', '7'])
    expect(s.screen).toEqual({ name: 'result' })
    expect(s.result).toMatchObject({ stationId: 'l.1', lineId: 'l', correct: 2, total: 2, stars: 3, bestBefore: 0, practice: false, wrongItems: [] })
    expect(s.save.stars['l.1']).toBe(3)
    expect(s.session).toBeNull()
  })

  test('まちがえた問題が wrongItems に入る', () => {
    const s = play(inQuiz(), ['b', '7'])
    expect(s.result!.wrongItems.map((i) => i.question.id)).toEqual(['q1'])
    expect(s.result!.stars).toBe(0)
  })

  test('練習では★を変えない', () => {
    const save = recordStationResult(createInitialSave(), 'l.1', 1)
    const s = play(inQuiz(true, save), ['a', '7'])
    expect(s.save.stars['l.1']).toBe(1)
    expect(s.result!.practice).toBe(true)
    expect(s.save.attempts.every((a) => a.practice)).toBe(true)
  })

  test('★は下がらない', () => {
    const save = recordStationResult(createInitialSave(), 'l.1', 3)
    const s = play(inQuiz(false, save), ['b', '7'])
    expect(s.save.stars['l.1']).toBe(3)
    expect(s.result!.bestBefore).toBe(3)
  })

  test('selectTrain は selectedTrainId を変える、openCollection で コレクション画面へ', () => {
    const s = reducer(initialState(createInitialSave()), { type: 'selectTrain', id: 'vehicle-fire' })
    expect(s.save.selectedTrainId).toBe('vehicle-fire')
    expect(reducer(s, { type: 'openCollection' }).screen).toEqual({ name: 'collection' })
  })

  test('駅が終わると result に starsBefore が入る', () => {
    const save = recordStationResult(createInitialSave(), 'x.1', 2)
    const s = play(inQuiz(false, save), ['a', '7'])
    expect(s.result!.starsBefore).toEqual({ 'x.1': 2 })
    expect(s.save.stars['l.1']).toBe(3)
  })

  test('toggleAutoSpeak で設定が反転する', () => {
    const s0 = initialState(createInitialSave())
    const s1 = reducer(s0, { type: 'toggleAutoSpeak' })
    expect(s1.save.settings.autoSpeak).toBe(false)
    expect(reducer(s1, { type: 'toggleAutoSpeak' }).save.settings.autoSpeak).toBe(true)
  })
})

describe('特別路線を つくる', () => {
  const line = { lineId: 'custom-abc', name: 'おうち線', color: '#E4007F', solver: 'child' as const, stationNames: [] }
  const question = { id: 'custom-q-1', type: 'number_input' as const, text: 'いくつ？', answer: 3, lineId: 'custom-abc', createdAt: AT }

  test('openMake で make 画面', () => {
    expect(reducer(initialState(createInitialSave()), { type: 'openMake' }).screen).toEqual({ name: 'make' })
  })
  test('addCustomLine は 路線を足す', () => {
    expect(reducer(initialState(createInitialSave()), { type: 'addCustomLine', line }).save.customLines).toEqual([line])
  })
  test('addCustomQuestion は 問題を足す', () => {
    expect(reducer(initialState(createInitialSave()), { type: 'addCustomQuestion', question }).save.customQuestions).toEqual([question])
  })
  test('nameCustomStation は 駅の名前を入れる', () => {
    const s1 = reducer(initialState(createInitialSave()), { type: 'addCustomLine', line })
    const s2 = reducer(s1, { type: 'nameCustomStation', lineId: 'custom-abc', n: 3, name: 'なまえ' })
    expect(s2.save.customLines[0].stationNames).toEqual(['', '', 'なまえ'])
    const s3 = reducer(s2, { type: 'nameCustomStation', lineId: 'custom-abc', n: 1, name: 'こうえん' })
    expect(s3.save.customLines[0].stationNames).toEqual(['こうえん', '', 'なまえ'])
  })
})

describe('保護者画面の 操作', () => {
  const s0 = () => initialState(createInitialSave())
  const lineA = { lineId: 'custom-a', name: 'A線', color: '#E4007F', solver: 'child' as const, stationNames: [] }
  const lineB = { lineId: 'custom-b', name: 'B線', color: '#00A0E9', solver: 'adult' as const, stationNames: [] }
  const qA = { id: 'custom-q-a', type: 'number_input' as const, text: 'A？', answer: 1, lineId: 'custom-a', createdAt: AT }
  const qB = { id: 'custom-q-b', type: 'number_input' as const, text: 'B？', answer: 2, lineId: 'custom-b', createdAt: AT }
  function twoLines(): AppState {
    const save = {
      ...createInitialSave(),
      customLines: [lineA, lineB],
      customQuestions: [qA, qB],
      stars: { 'custom-a.1': 3 as const, 'custom-b.1': 2 as const, 'jr-kyoto.osaka': 1 as const },
      stationStats: { 'custom-a.1': { plays: 1, correct: 5, wrong: 0 }, 'custom-b.1': { plays: 2, correct: 4, wrong: 1 } },
      hiddenQuestionIds: ['custom-q-a', 'custom-q-b', 'ja.opposite.01'],
      unlockedUpTo: { 'custom-a': 1, 'custom-b': 1 },
    }
    return initialState(save)
  }

  test('openPasscode・openParent で 画面が かわる', () => {
    expect(reducer(s0(), { type: 'openPasscode' }).screen).toEqual({ name: 'passcode' })
    expect(reducer(s0(), { type: 'openParent' }).screen).toEqual({ name: 'parent' })
  })

  test('setQuestionHidden は つけると 入り 外すと 消える', () => {
    const s1 = reducer(s0(), { type: 'setQuestionHidden', id: 'q1', hidden: true })
    const s2 = reducer(s1, { type: 'setQuestionHidden', id: 'q1', hidden: true })
    expect(s2.save.hiddenQuestionIds).toEqual(['q1'])
    expect(reducer(s2, { type: 'setQuestionHidden', id: 'q1', hidden: false }).save.hiddenQuestionIds).toEqual([])
  })

  test('setUnlockedUpTo は 0 なら キーを 消す', () => {
    const s1 = reducer(s0(), { type: 'setUnlockedUpTo', lineId: 'jr-kyoto', n: 3 })
    expect(s1.save.unlockedUpTo).toEqual({ 'jr-kyoto': 3 })
    expect(reducer(s1, { type: 'setUnlockedUpTo', lineId: 'jr-kyoto', n: 0 }).save.unlockedUpTo).toEqual({})
  })

  test('setSettings は 一部だけ 変える', () => {
    const s = reducer(s0(), { type: 'setSettings', settings: { questionsPerStation: 7 } })
    expect(s.save.settings).toEqual({ questionsPerStation: 7, autoSpeak: true, sound: true })
  })

  test('replaceSave は 保存を 置きかえて ホームへ', () => {
    const next = { ...createInitialSave(), stars: { 'a.1': 3 as const } }
    const s = reducer({ ...s0(), screen: { name: 'parent' } }, { type: 'replaceSave', save: next })
    expect(s.save).toEqual(next)
    expect(s.screen).toEqual({ name: 'home' })
  })

  test('resetProgress は ★を 消して 特別路線を 残す', () => {
    const s = reducer(twoLines(), { type: 'resetProgress' })
    expect(s.save.stars).toEqual({})
    expect(s.save.customLines).toHaveLength(2)
  })

  test('deleteCustomLine は その路線だけ消す', () => {
    const s = reducer(twoLines(), { type: 'deleteCustomLine', lineId: 'custom-a' })
    expect(s.save.customLines).toEqual([lineB])
    expect(s.save.customQuestions).toEqual([qB])
    expect(s.save.stars).toEqual({ 'custom-b.1': 2, 'jr-kyoto.osaka': 1 })
    expect(s.save.stationStats).toEqual({ 'custom-b.1': { plays: 2, correct: 4, wrong: 1 } })
    expect(s.save.hiddenQuestionIds).toEqual(['custom-q-b', 'ja.opposite.01'])
    expect(s.save.unlockedUpTo).toEqual({ 'custom-b': 1 })
  })

  test('deleteCustomQuestion は 問題と 出さないの ID を消す', () => {
    const s = reducer(twoLines(), { type: 'deleteCustomQuestion', id: 'custom-q-a' })
    expect(s.save.customQuestions).toEqual([qB])
    expect(s.save.hiddenQuestionIds).toEqual(['custom-q-b', 'ja.opposite.01'])
  })

  test('updateCustomLine は 名前・色・答える人を 変える', () => {
    const s = reducer(twoLines(), { type: 'updateCustomLine', lineId: 'custom-a', patch: { name: 'あたらしい線', color: '#8FC31F', solver: 'adult' } })
    expect(s.save.customLines[0]).toEqual({ ...lineA, name: 'あたらしい線', color: '#8FC31F', solver: 'adult' })
    expect(s.save.customLines[1]).toEqual(lineB)
  })

  test('updateCustomQuestion は 同じ id を 置きかえる', () => {
    const edited = { ...qA, text: 'なおした？', answer: 9 }
    const s = reducer(twoLines(), { type: 'updateCustomQuestion', question: edited })
    expect(s.save.customQuestions).toEqual([edited, qB])
  })
})

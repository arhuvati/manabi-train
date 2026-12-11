import { describe, expect, test } from 'vitest'
import { backupFileName, exportSave, importSave, resetProgress } from './backup'
import { createInitialSave } from './save'
import type { SaveData } from './types'

function fullSave(): SaveData {
  return {
    ...createInitialSave(),
    stars: { 'jr-kyoto.osaka': 3, 'custom-a.1': 2 },
    attempts: [{ at: '2026-12-10T00:00:00Z', stationId: 'jr-kyoto.osaka', statKey: 'q', correct: true, practice: false }],
    stats: { q: { correct: 1, wrong: 0 } },
    stationStats: { 'jr-kyoto.osaka': { plays: 1, correct: 1, wrong: 0 } },
    hiddenQuestionIds: ['ja.opposite.01'],
    customLines: [{ lineId: 'custom-a', name: 'おうち線', color: '#E4007F', solver: 'child', stationNames: ['こうえん'] }],
    customQuestions: [{ id: 'custom-q-1', type: 'number_input', text: 'いくつ？', answer: 3, lineId: 'custom-a', createdAt: '2026-12-10T00:00:00Z' }],
    unlockedUpTo: { 'jr-kyoto': 4 },
    selectedTrainId: 'vehicle-fire',
    settings: { questionsPerStation: 3, autoSpeak: false, sound: false },
  }
}

describe('backup', () => {
  test('backupFileName は 端末の日付で 8 けた', () => {
    expect(backupFileName(new Date(2026, 11, 1))).toBe('manabi_backup_20261201.json')
    expect(backupFileName(new Date(2027, 0, 31, 23, 59))).toBe('manabi_backup_20270131.json')
  })

  test('書き出して 読み込むと 同じ', () => {
    const save = fullSave()
    expect(importSave(exportSave(save))).toEqual(save)
  })

  test.each([
    ['空', ''],
    ['こわれた JSON', '{'],
    ['配列', '[]'],
    ['version 2', '{"version":2}'],
    ['ほかのアプリ', '{"foo":1}'],
  ])('importSave は 読めない中身で null（%s）', (_name, text) => {
    expect(importSave(text)).toBeNull()
  })

  test('resetProgress は 進み具合だけ 初期に戻す', () => {
    const save = fullSave()
    const r = resetProgress(save)
    expect(r.stars).toEqual({})
    expect(r.attempts).toEqual([])
    expect(r.stats).toEqual({})
    expect(r.stationStats).toEqual({})
    expect(r.unlockedUpTo).toEqual({})
    expect(r.selectedTrainId).toBe('futsu')
    expect(r.customLines).toEqual(save.customLines)
    expect(r.customQuestions).toEqual(save.customQuestions)
    expect(r.hiddenQuestionIds).toEqual(save.hiddenQuestionIds)
    expect(r.settings).toEqual(save.settings)
  })
})

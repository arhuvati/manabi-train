import { expect, test } from 'vitest'
import { prefById } from '../prefectures'
import { fixedQuestions } from './index'
import { shinkansenQuestions } from './shinkansen'

test('しんかんせん 15 問以上・ID 重複なし・fixedQuestions に入っている', () => {
  expect(shinkansenQuestions.length).toBeGreaterThanOrEqual(15)
  const ids = shinkansenQuestions.map((q) => q.id)
  expect(new Set(ids).size).toBe(ids.length)
  for (const q of shinkansenQuestions) expect(fixedQuestions[q.id]).toBe(q)
})

test('choice は 4 択で正解を含む、map_tap の target は 47 県のどれか、全問に うんちく', () => {
  let taps = 0
  for (const q of shinkansenQuestions) {
    expect(q.explanation, q.id).toBeTruthy()
    if (q.type === 'choice') {
      expect(q.choices, q.id).toHaveLength(4)
      expect(new Set(q.choices).size, q.id).toBe(4)
      expect(q.choices, q.id).toContain(q.answer)
    } else {
      taps++
      expect(prefById(q.target), q.id).toBeTruthy()
      expect(q.vehicle).toBe('🚄')
      expect(q.speakText, q.id).not.toContain('🚄')
    }
  }
  expect(taps).toBeGreaterThanOrEqual(8)
})

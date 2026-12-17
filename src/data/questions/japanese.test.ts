import { describe, expect, test } from 'vitest'
import { rubyReading } from '../../domain/ruby'
import { fixedQuestions } from './index'
import { nakamaQuestions, oppositeQuestions } from './japanese'

test('はんたい・なかま は各 15 問以上', () => {
  expect(oppositeQuestions.length).toBeGreaterThanOrEqual(15)
  expect(nakamaQuestions.length).toBeGreaterThanOrEqual(15)
})

test('ID が重複しない', () => {
  const ids = [...oppositeQuestions, ...nakamaQuestions].map((q) => q.id)
  expect(new Set(ids).size).toBe(ids.length)
})

test('4択で正解をちょうど 1 つ含み重複なし、はんたいは display と speakText がある', () => {
  for (const q of [...oppositeQuestions, ...nakamaQuestions]) {
    expect(q.choices, q.id).toHaveLength(4)
    expect(new Set(q.choices).size, q.id).toBe(4)
    expect(q.choices.filter((c) => c === q.answer), q.id).toHaveLength(1)
  }
  for (const q of oppositeQuestions) {
    expect(q.display, q.id).toBeTruthy()
    expect(q.speakText, q.id).toContain(rubyReading(q.display!))
    expect(q.choices, q.id).not.toContain(q.display)
  }
  for (const q of nakamaQuestions) expect(q.explanation, q.id).toBeTruthy()
})

test('fixedQuestions に全部入っている', () => {
  for (const q of [...oppositeQuestions, ...nakamaQuestions]) expect(fixedQuestions[q.id]).toBe(q)
})

describe('好きな ものの 問題（第9段階）', () => {
  test('はんたい・なかまに 好きな ものの 問題が 末尾に ある', () => {
    expect(oppositeQuestions).toHaveLength(18 + 3)
    expect(nakamaQuestions).toHaveLength(16 + 3)
    expect(oppositeQuestions.at(-3)!.display).toBe('{上|のぼ}り')
    expect(oppositeQuestions.at(-3)!.answer).toBe('{下|くだ}り')
    expect(nakamaQuestions.at(-3)!.answer).toBe('{消防車|しょうぼうしゃ}')
    expect(nakamaQuestions.at(-3)!.choices).toContain('のぞみ')
  })
})

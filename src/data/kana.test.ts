import { expect, test } from 'vitest'
import { kanaRows } from './kana'

test('basic は 46 行', () => {
  expect(kanaRows.filter((r) => r.set === 'basic')).toHaveLength(46)
})

test('hira・kata に重複がない', () => {
  expect(new Set(kanaRows.map((r) => r.hira)).size).toBe(kanaRows.length)
  expect(new Set(kanaRows.map((r) => r.kata)).size).toBe(kanaRows.length)
})

test('kata はすべてカタカナ、hira はひらがな（長音は ー）', () => {
  for (const r of kanaRows) {
    expect(r.kata).toMatch(/^[゠-ヿ]+$/)
    expect(r.hira).toMatch(/^[ぁ-ゟー]+$/)
  }
})

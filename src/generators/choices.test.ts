import { expect, test } from 'vitest'
import { createRng } from '../domain/random'
import { makeNumberChoices, pickDistractors } from './choices'

test('makeNumberChoices は 4つ・重複なし・0以上・正解を含む', () => {
  const rng = createRng(11)
  for (let answer = 0; answer <= 99; answer++) {
    const c = makeNumberChoices(answer, rng)
    expect(c).toHaveLength(4)
    expect(new Set(c).size).toBe(4)
    expect(c).toContain(String(answer))
    for (const x of c) {
      expect(Number.isInteger(Number(x))).toBe(true)
      expect(Number(x)).toBeGreaterThanOrEqual(0)
    }
  }
})

test('pickDistractors は答えと重複を除いて 3 つ', () => {
  const rng = createRng(12)
  for (let i = 0; i < 50; i++) {
    const d = pickDistractors('ア', ['ア', 'イ', 'イ', 'ウ', 'エ', 'オ'], rng)
    expect(d).toHaveLength(3)
    expect(new Set(d).size).toBe(3)
    expect(d).not.toContain('ア')
  }
})

test('pickDistractors は prefer を先に使う', () => {
  const rng = createRng(13)
  for (let i = 0; i < 50; i++) {
    expect(pickDistractors('シ', ['シ', 'ア', 'イ', 'ウ', 'エ', 'ツ'], rng, ['ツ'])).toContain('ツ')
  }
})

test('pickDistractors は足りなければ throw', () => {
  expect(() => pickDistractors('ア', ['ア', 'イ', 'ウ'], createRng(1))).toThrow('choices: not enough distractors')
})

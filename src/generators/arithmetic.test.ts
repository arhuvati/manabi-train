import { describe, expect, test } from 'vitest'
import { createRng } from '../domain/random'
import { generateArithmetic, makeAdd, makeMissing, makeSequence, makeSub, type AddRule, type SubRule } from './arithmetic'
import { generateQuestion } from './index'

const N = 1000

describe('makeAdd', () => {
  test('add carry none は一の位がくりあがらない', () => {
    const rule: AddRule = { kind: 'add', a: [10, 99], b: [1, 9], sumMax: 99, carry: 'none', input: 'number' }
    const rng = createRng(1)
    for (let i = 0; i < N; i++) {
      const { a, b, answer } = makeAdd(rule, rng)
      expect((a % 10) + (b % 10)).toBeLessThan(10)
      expect(a).toBeGreaterThanOrEqual(10)
      expect(a).toBeLessThanOrEqual(99)
      expect(b).toBeGreaterThanOrEqual(1)
      expect(b).toBeLessThanOrEqual(9)
      expect(answer).toBe(a + b)
      expect(answer).toBeLessThanOrEqual(99)
    }
  })

  test('add carry required は必ずくりあがる', () => {
    const rule: AddRule = { kind: 'add', a: [1, 99], b: [1, 99], sumMax: 99, carry: 'required', input: 'number' }
    const rng = createRng(2)
    for (let i = 0; i < N; i++) {
      const { a, b } = makeAdd(rule, rng)
      expect((a % 10) + (b % 10)).toBeGreaterThanOrEqual(10)
      expect(a + b).toBeLessThanOrEqual(99)
    }
  })

  test('add sumMax を守る', () => {
    const rule: AddRule = { kind: 'add', a: [1, 9], b: [1, 9], sumMax: 10, carry: 'any', input: 'choice' }
    const rng = createRng(3)
    for (let i = 0; i < N; i++) {
      const { a, b } = makeAdd(rule, rng)
      expect(a + b).toBeLessThanOrEqual(10)
    }
  })
})

describe('makeSub', () => {
  test('sub borrow none はくりさがらず答えは0以上', () => {
    const rule: SubRule = { kind: 'sub', a: [10, 99], b: [1, 9], borrow: 'none', input: 'number' }
    const rng = createRng(4)
    for (let i = 0; i < N; i++) {
      const { a, b, answer } = makeSub(rule, rng)
      expect(a % 10).toBeGreaterThanOrEqual(b % 10)
      expect(answer).toBe(a - b)
      expect(answer).toBeGreaterThanOrEqual(0)
    }
  })

  test('sub borrow required は必ずくりさがり答えは0以上', () => {
    const rule: SubRule = { kind: 'sub', a: [10, 99], b: [1, 99], borrow: 'required', input: 'number' }
    const rng = createRng(5)
    for (let i = 0; i < N; i++) {
      const { a, b, answer } = makeSub(rule, rng)
      expect(a % 10).toBeLessThan(b % 10)
      expect(answer).toBeGreaterThanOrEqual(0)
    }
  })
})

describe('generateArithmetic', () => {
  test('choice は4択で正解を含む', () => {
    const rule: AddRule = { kind: 'add', a: [1, 9], b: [1, 9], sumMax: 10, carry: 'any', input: 'choice' }
    const g = generateArithmetic(rule, createRng(6), 'q1')
    expect(g.templateId).toBe('add')
    expect(g.question.id).toBe('q1')
    if (g.question.type !== 'choice') throw new Error('choice のはず')
    expect(g.question.choices).toHaveLength(4)
    expect(g.question.choices).toContain(g.question.answer)
    expect(g.question.text).toMatch(/^\d+ \+ \d+ = \?$/)
    expect(g.question.speakText).toMatch(/^\d+ たす \d+ は？$/)
  })

  test('number は number_input で答えが数', () => {
    const rule: SubRule = { kind: 'sub', a: [10, 99], b: [1, 9], borrow: 'none', input: 'number' }
    const g = generateArithmetic(rule, createRng(7), 'q2')
    expect(g.templateId).toBe('sub')
    if (g.question.type !== 'number_input') throw new Error('number_input のはず')
    const [a, b] = g.question.text.match(/\d+/g)!.map(Number)
    expect(g.question.answer).toBe(a - b)
    expect(g.question.speakText).toBe(`${a} ひく ${b} は？`)
  })

  test('かなえられないルールは例外', () => {
    const rule: AddRule = { kind: 'add', a: [50, 60], b: [50, 60], sumMax: 10, carry: 'any', input: 'number' }
    expect(() => makeAdd(rule, createRng(8))).toThrow('generator: impossible rule')
  })
})

describe('makeMissing', () => {
  test('makeMissing は式が成り立ち、□は1以上', () => {
    const rng = createRng(21)
    const ops = new Set<string>()
    const blanks = new Set<string>()
    for (let i = 0; i < N; i++) {
      const m = makeMissing(20, rng)
      ops.add(m.op)
      blanks.add(m.blank)
      if (m.op === '+') expect(m.a + m.b).toBe(m.c)
      else expect(m.a - m.b).toBe(m.c)
      for (const v of [m.a, m.b, m.c]) {
        expect(v).toBeGreaterThanOrEqual(0)
        expect(v).toBeLessThanOrEqual(20)
      }
      expect(m[m.blank]).toBeGreaterThanOrEqual(1)
    }
    expect([...ops].sort()).toEqual(['+', '-'])
    expect([...blanks].sort()).toEqual(['a', 'b'])
  })
})

describe('makeSequence', () => {
  test('makeSequence は差が一定で 99 以下', () => {
    const rng = createRng(22)
    for (let i = 0; i < N; i++) {
      const { terms, blankIndex } = makeSequence([1, 2, 5, 10], 20, rng)
      expect(terms).toHaveLength(4)
      const d = terms[1] - terms[0]
      expect([1, 2, 5, 10]).toContain(d)
      for (let k = 1; k < 4; k++) expect(terms[k] - terms[k - 1]).toBe(d)
      expect(terms[0]).toBeGreaterThanOrEqual(0)
      expect(terms[0]).toBeLessThanOrEqual(20)
      expect(terms[3]).toBeLessThanOrEqual(99)
      expect(blankIndex).toBeGreaterThanOrEqual(0)
      expect(blankIndex).toBeLessThanOrEqual(3)
    }
  })
})

describe('generateQuestion', () => {
  test('missing は number_input で答えが □ の値', () => {
    const rng = createRng(23)
    for (let i = 0; i < 200; i++) {
      const g = generateQuestion({ kind: 'missing', max: 20 }, rng, 'm')
      expect(g.templateId).toBe('missing')
      if (g.question.type !== 'number_input') throw new Error('number_input のはず')
      const t = g.question.text
      expect(t).toContain('□')
      const filled = t.replace('□', String(g.question.answer)).replace('=', '===')
      expect(Function(`return ${filled}`)()).toBe(true)
    }
  })

  test('sequence は number_input で答えが □ の値', () => {
    const rng = createRng(24)
    for (let i = 0; i < 200; i++) {
      const g = generateQuestion({ kind: 'sequence', steps: [1, 2, 5, 10], startMax: 20 }, rng, 's')
      expect(g.templateId).toBe('sequence')
      if (g.question.type !== 'number_input') throw new Error('number_input のはず')
      const nums = g.question.text.replace('□', String(g.question.answer)).split(', ').map(Number)
      expect(nums).toHaveLength(4)
      expect(nums[2] - nums[1]).toBe(nums[1] - nums[0])
      expect(nums[3] - nums[2]).toBe(nums[1] - nums[0])
    }
  })

  test('add / sub を振り分ける', () => {
    const g = generateQuestion({ kind: 'sub', a: [2, 10], b: [1, 10], borrow: 'any', input: 'choice' }, createRng(9), 'x')
    expect(g.templateId).toBe('sub')
  })

  test('未実装の kind で例外', () => {
    expect(() => generateQuestion({ kind: 'music-note' } as never, createRng(10), 'x')).toThrow('generator not implemented: music-note')
  })
})

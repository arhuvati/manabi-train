import { randInt, type Rng } from '../domain/random'
import type { GeneratorRule, Generated, Question } from '../domain/types'
import { makeNumberChoices } from './choices'

export type AddRule = Extract<GeneratorRule, { kind: 'add' }>
export type SubRule = Extract<GeneratorRule, { kind: 'sub' }>

const MAX_TRIES = 1000

function retry<T>(rng: Rng, make: (rng: Rng) => T | null): T {
  for (let i = 0; i < MAX_TRIES; i++) {
    const v = make(rng)
    if (v !== null) return v
  }
  throw new Error('generator: impossible rule')
}

export function makeAdd(rule: AddRule, rng: Rng): { a: number; b: number; answer: number } {
  return retry(rng, (r) => {
    const a = randInt(r, rule.a[0], rule.a[1])
    const b = randInt(r, rule.b[0], rule.b[1])
    if (a + b > rule.sumMax) return null
    const carries = (a % 10) + (b % 10) >= 10
    if (rule.carry === 'none' && carries) return null
    if (rule.carry === 'required' && !carries) return null
    return { a, b, answer: a + b }
  })
}

export function makeSub(rule: SubRule, rng: Rng): { a: number; b: number; answer: number } {
  return retry(rng, (r) => {
    const a = randInt(r, rule.a[0], rule.a[1])
    const b = randInt(r, rule.b[0], rule.b[1])
    if (a - b < 0) return null
    const borrows = a % 10 < b % 10
    if (rule.borrow === 'none' && borrows) return null
    if (rule.borrow === 'required' && !borrows) return null
    return { a, b, answer: a - b }
  })
}

export type Missing = { a: number; b: number; c: number; op: '+' | '-'; blank: 'a' | 'b' }

/** a op b = c の a か b を □ にする。□ の値は 1 以上、すべて 0〜max */
export function makeMissing(max: number, rng: Rng): Missing {
  return retry(rng, (r) => {
    const op = r() < 0.5 ? '+' : '-'
    const blank = r() < 0.5 ? 'a' : 'b'
    let a: number, b: number, c: number
    if (op === '+') {
      c = randInt(r, 1, max)
      a = randInt(r, 0, c)
      b = c - a
    } else {
      a = randInt(r, 1, max)
      b = randInt(r, 0, a)
      c = a - b
    }
    const m: Missing = { a, b, c, op, blank }
    return m[blank] >= 1 ? m : null
  })
}

/** 4 項の増える数列。差は steps から 1 つ、初項 0〜startMax、すべて 99 以下 */
export function makeSequence(steps: readonly number[], startMax: number, rng: Rng): { terms: number[]; blankIndex: number } {
  return retry(rng, (r) => {
    const d = steps[Math.floor(r() * steps.length)]
    const start = randInt(r, 0, startMax)
    const terms = [0, 1, 2, 3].map((k) => start + d * k)
    if (terms[3] > 99) return null
    return { terms, blankIndex: randInt(r, 0, 3) }
  })
}

function generateMissing(rule: Extract<GeneratorRule, { kind: 'missing' }>, rng: Rng, id: string): Generated {
  const m = makeMissing(rule.max, rng)
  const show = (k: 'a' | 'b') => (m.blank === k ? '□' : String(m[k]))
  const say = (k: 'a' | 'b') => (m.blank === k ? 'しかく' : String(m[k]))
  const opWord = m.op === '+' ? 'たす' : 'ひく'
  return {
    templateId: 'missing',
    question: {
      id,
      type: 'number_input',
      text: `${show('a')} ${m.op} ${show('b')} = ${m.c}`,
      speakText: `${say('a')} ${opWord} ${say('b')} は ${m.c}。しかくに はいる かずは？`,
      answer: m[m.blank],
    },
  }
}

function generateSequence(rule: Extract<GeneratorRule, { kind: 'sequence' }>, rng: Rng, id: string): Generated {
  const { terms, blankIndex } = makeSequence(rule.steps, rule.startMax, rng)
  const shown = terms.map((t, i) => (i === blankIndex ? '□' : String(t)))
  const said = terms.map((t, i) => (i === blankIndex ? 'しかく' : String(t)))
  return {
    templateId: 'sequence',
    question: {
      id,
      type: 'number_input',
      text: shown.join(', '),
      speakText: `${said.join('、')}。しかくに はいる かずは？`,
      answer: terms[blankIndex],
    },
  }
}

export const arithmeticGenerators = { missing: generateMissing, sequence: generateSequence }

export function numberQuestion(
  id: string,
  input: 'choice' | 'number',
  text: string,
  speakText: string | undefined,
  answer: number,
  rng: Rng,
): Question {
  if (input === 'choice') {
    return { id, type: 'choice', text, speakText, choices: makeNumberChoices(answer, rng), answer: String(answer) }
  }
  return { id, type: 'number_input', text, speakText, answer }
}

export function generateArithmetic(rule: AddRule | SubRule, rng: Rng, id: string): Generated {
  if (rule.kind === 'add') {
    const { a, b, answer } = makeAdd(rule, rng)
    return { templateId: 'add', question: numberQuestion(id, rule.input, `${a} + ${b} = ?`, `${a} たす ${b} は？`, answer, rng) }
  }
  const { a, b, answer } = makeSub(rule, rng)
  return { templateId: 'sub', question: numberQuestion(id, rule.input, `${a} - ${b} = ?`, `${a} ひく ${b} は？`, answer, rng) }
}

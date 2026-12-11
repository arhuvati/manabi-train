// こくごの生成器：データ表から4択を作る
import { confusableKata, kanaRows } from '../data/kana'
import { kanjiRows } from '../data/kanji'
import { kanjiWords, katakanaWords } from '../data/words'
import { pick, shuffle, type Rng } from '../domain/random'
import type { GeneratorRule, Generated } from '../domain/types'
import { pickDistractors } from './choices'

type Rule<K extends GeneratorRule['kind']> = Extract<GeneratorRule, { kind: K }>

function choices(answer: string, pool: readonly string[], rng: Rng, prefer?: readonly string[]): string[] {
  return shuffle(rng, [answer, ...pickDistractors(answer, pool, rng, prefer)])
}

export function generateKana(rule: Rule<'kana-to-katakana'>, rng: Rng, id: string): Generated {
  const rows = kanaRows.filter((r) => r.set === rule.set)
  const row = pick(rng, rows)
  const pool = rows.map((r) => r.kata)
  const prefer = [
    ...(confusableKata[row.kata] ?? []),
    ...(rule.set === 'extended' ? pool.filter((k) => k.length === row.kata.length) : []),
  ]
  return {
    templateId: `kana:${row.hira}`,
    question: {
      id,
      type: 'choice',
      text: 'カタカナは どれ？',
      display: row.hira,
      speakText: `${row.hira} の カタカナは どれ？`,
      choices: choices(row.kata, pool, rng, prefer),
      answer: row.kata,
    },
  }
}

export function generateKatakanaWord(rule: Rule<'katakana-word'>, rng: Rng, id: string): Generated {
  const rows = katakanaWords.filter((w) => rule.categories.includes(w.category))
  const w = pick(rng, rows)
  if (rng() < 0.5) {
    return {
      templateId: `kword:${w.kata}:write`,
      question: {
        id,
        type: 'choice',
        text: 'カタカナで かくと どれ？',
        display: w.hira,
        speakText: `${w.hira} を カタカナで かくと どれ？`,
        choices: choices(w.kata, rows.map((r) => r.kata), rng),
        answer: w.kata,
      },
    }
  }
  return {
    templateId: `kword:${w.kata}:read`,
    question: {
      id,
      type: 'choice',
      text: 'なんて よむ？',
      display: w.kata,
      speakText: 'この ことばは なんて よむ？',
      choices: choices(w.hira, rows.map((r) => r.hira), rng),
      answer: w.hira,
    },
  }
}

/** かんじ・かんじの ことば 共通：字→よみ（read）と よみ→字（write）を半々で出す */
type ReadRow = { face: string; readings: readonly string[]; explanation: string }

function readOrWrite(
  rows: readonly ReadRow[],
  rng: Rng,
  id: string,
  key: string,
  texts: { read: string; write: (y: string) => string },
): Generated {
  const row = pick(rng, rows)
  const y = row.readings[0]
  if (rng() < 0.5) {
    const pool = rows.map((r) => r.readings[0]).filter((r) => !row.readings.includes(r))
    return {
      templateId: `${key}:${row.face}:read`,
      question: {
        id,
        type: 'choice',
        text: texts.read,
        display: row.face,
        speakText: texts.read,
        choices: choices(y, pool, rng),
        answer: y,
        explanation: row.explanation,
      },
    }
  }
  const pool = rows.filter((r) => !r.readings.includes(y)).map((r) => r.face)
  return {
    templateId: `${key}:${row.face}:write`,
    question: {
      id,
      type: 'choice',
      text: texts.write(y),
      speakText: texts.write(y),
      choices: choices(row.face, pool, rng),
      answer: row.face,
      explanation: row.explanation,
    },
  }
}

export function generateKanjiReading(rule: Rule<'kanji-reading'>, rng: Rng, id: string): Generated {
  const rows = kanjiRows
    .filter((r) => r.group === rule.group)
    .map((r) => ({ face: r.char, readings: r.readings, explanation: `「${r.char}」は 「${r.readings[0]}」と よむよ${r.example === r.char ? "" : `。れい：${r.example}`}` }))
  if (rows.length === 0) throw new Error(`kanji: unknown group ${rule.group}`)
  return readOrWrite(rows, rng, id, 'kanji', {
    read: 'この かんじの よみかたは どれ？',
    write: (y) => `「${y}」は どの かんじ？`,
  })
}

export function generateKanjiWord(rule: Rule<'kanji-word'>, rng: Rng, id: string): Generated {
  const rows = kanjiWords
    .filter((w) => rule.categories.includes(w.category))
    .map((w) => ({ face: w.word, readings: [w.reading], explanation: `「${w.word}」は 「${w.reading}」と よむよ` }))
  return readOrWrite(rows, rng, id, 'kword-kanji', {
    read: 'この ことばの よみかたは どれ？',
    write: (y) => `「${y}」は どれ？`,
  })
}

import type { Rng } from '../domain/random'
import type { GeneratorRule, Generated } from '../domain/types'
import { arithmeticGenerators, generateArithmetic } from './arithmetic'
import { generateKana, generateKanjiReading, generateKanjiWord, generateKatakanaWord } from './japanese'
import { generateMapPref, generateMapRegion, generateMapShape } from './map'
import { generateStory } from './story'

type Kind = GeneratorRule['kind']
type GeneratorFn<K extends Kind> = (rule: Extract<GeneratorRule, { kind: K }>, rng: Rng, id: string) => Generated

/** ルールの kind → 生成関数 の登録表。新しい問題の種類はここに足す */
const registry: { [K in Kind]?: GeneratorFn<K> } = {
  add: generateArithmetic,
  sub: generateArithmetic,
  missing: arithmeticGenerators.missing,
  sequence: arithmeticGenerators.sequence,
  story: generateStory,
  'kana-to-katakana': generateKana,
  'katakana-word': generateKatakanaWord,
  'kanji-reading': generateKanjiReading,
  'kanji-word': generateKanjiWord,
  'map-region': generateMapRegion,
  'map-pref': generateMapPref,
  'map-shape': generateMapShape,
}

export function generateQuestion(rule: GeneratorRule, rng: Rng, id: string): Generated {
  const fn = registry[rule.kind] as GeneratorFn<Kind> | undefined
  if (!fn) throw new Error(`generator not implemented: ${rule.kind}`)
  return fn(rule as never, rng, id)
}

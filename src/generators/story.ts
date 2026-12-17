import { pick, type Rng } from '../domain/random'
import type { GeneratorRule, Generated } from '../domain/types'
import { numberQuestion } from './arithmetic'
import { storyTemplates } from './storyTemplates'
import { isTheme } from './themes'

export function generateStory(rule: Extract<GeneratorRule, { kind: 'story' }>, rng: Rng, id: string): Generated {
  const candidates = storyTemplates.filter((t) => t.tags.some((tag) => rule.tags.includes(tag)))
  if (candidates.length === 0) throw new Error(`story: no template for tags ${rule.tags.join(',')}`)
  const t = pick(rng, candidates)
  const { text, speakText, answer } = t.make(rng)
  // テーマは tags の うち 好きな ものの 最初の もの（shop・compare だけなら なし）
  return { templateId: t.id, theme: t.tags.find(isTheme), question: numberQuestion(id, t.input, text, speakText, answer, rng) }
}

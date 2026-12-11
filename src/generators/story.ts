import { pick, type Rng } from '../domain/random'
import type { GeneratorRule, Generated } from '../domain/types'
import { numberQuestion } from './arithmetic'
import { storyTemplates } from './storyTemplates'

export function generateStory(rule: Extract<GeneratorRule, { kind: 'story' }>, rng: Rng, id: string): Generated {
  const candidates = storyTemplates.filter((t) => t.tags.some((tag) => rule.tags.includes(tag)))
  if (candidates.length === 0) throw new Error(`story: no template for tags ${rule.tags.join(',')}`)
  const t = pick(rng, candidates)
  const { text, speakText, answer } = t.make(rng)
  return { templateId: t.id, question: numberQuestion(id, t.input, text, speakText, answer, rng) }
}

import type { Question } from '../../domain/types'
import { nakamaQuestions, oppositeQuestions } from './japanese'
import { shinkansenQuestions } from './shinkansen'

/** 固定問題（ID → 問題） */
export const fixedQuestions: Readonly<Record<string, Question>> = Object.fromEntries(
  [...oppositeQuestions, ...nakamaQuestions, ...shinkansenQuestions].map((q) => [q.id, q]),
)

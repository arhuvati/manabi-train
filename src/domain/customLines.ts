// 特別路線（親子で作る路線）：保存データから 路線と駅を組み立てる。設計書 2-5・7章
import { builtInLines } from '../data/areas/kansai'
import { fixedQuestions } from '../data/questions'
import type { CustomQuestion, Line, Question, SaveData } from './types'

/** 何問で 駅が 1 つ できるか */
export const STATION_SIZE = 5

/** 特別路線の色（組み込みの路線の色と重ならない 6 色） */
export const CUSTOM_COLORS: readonly string[] = ['#E4007F', '#00A0E9', '#8FC31F', '#F39800', '#9B59B6', '#7F5539']

/** prefix ＋ 0-9a-z の 8 文字 */
export function makeId(prefix: 'custom-' | 'custom-q-', rand: () => number = Math.random): string {
  const chars = '0123456789abcdefghijklmnopqrstuvwxyz'
  let s = ''
  for (let i = 0; i < 8; i++) s += chars[Math.floor(rand() * chars.length)]
  return prefix + s
}

/** その路線の問題（古い順） */
function lineQuestions(save: SaveData, lineId: string): CustomQuestion[] {
  return save.customQuestions
    .filter((q) => q.lineId === lineId)
    .sort((a, b) => (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0))
}

export function buildCustomLines(save: SaveData): Line[] {
  return save.customLines.map((cl) => {
    const qs = lineQuestions(save, cl.lineId)
    const count = Math.floor(qs.length / STATION_SIZE)
    const stations = Array.from({ length: count }, (_, i) => {
      const name = cl.stationNames[i]?.trim() || `えき ${i + 1}`
      return {
        stationId: `${cl.lineId}.${i + 1}`,
        name,
        nameKana: name,
        topic: '',
        source: { kind: 'list' as const, questionIds: qs.slice(i * STATION_SIZE, (i + 1) * STATION_SIZE).map((q) => q.id) },
      }
    })
    return {
      lineId: cl.lineId,
      name: cl.name,
      nameKana: cl.name,
      kind: 'custom' as const,
      subject: 'custom' as const,
      color: cl.color,
      solver: cl.solver,
      stations,
    }
  })
}

/** 組み込みの路線 ＋ 特別路線 */
export function allLines(save: SaveData): readonly Line[] {
  return [...builtInLines, ...buildCustomLines(save)]
}

/** 固定問題 ＋ 特別路線の問題（ID → 問題） */
export function allQuestions(save: SaveData): Readonly<Record<string, Question>> {
  const out: Record<string, Question> = { ...fixedQuestions }
  for (const cq of save.customQuestions) {
    const { lineId: _lineId, createdAt: _createdAt, ...question } = cq
    out[cq.id] = question
  }
  return out
}

/** あと何問で 次の駅が できるか（1〜5） */
export function questionsUntilNextStation(save: SaveData, lineId: string): number {
  return STATION_SIZE - (lineQuestions(save, lineId).length % STATION_SIZE)
}

// ---- 子どもが書く もんだいの したがき ----

export type Draft =
  | { kind: 'choice'; text: string; answer: string; wrongs: string[]; explanation: string }
  | { kind: 'number'; text: string; answer: string; explanation: string }

export type DraftProblem = 'text' | 'answer' | 'wrongs' | 'same'

const NUMBER_ANSWER = /^\d{1,3}$/

/** 足りない ところ（空なら ほぞん できる） */
export function validateDraft(d: Draft): DraftProblem[] {
  const out: DraftProblem[] = []
  if (d.text.trim() === '') out.push('text')
  const answer = d.answer.trim()
  if (d.kind === 'number') {
    if (!NUMBER_ANSWER.test(answer)) out.push('answer')
    return out
  }
  if (answer === '') out.push('answer')
  const wrongs = d.wrongs.map((w) => w.trim()).filter((w) => w !== '')
  if (wrongs.length === 0) out.push('wrongs')
  const all = answer === '' ? wrongs : [answer, ...wrongs]
  if (new Set(all).size < all.length) out.push('same')
  return out
}

export function draftToQuestion(d: Draft, id: string, lineId: string, at: string): CustomQuestion {
  const explanation = d.explanation.trim()
  const extra = explanation ? { explanation } : {}
  if (d.kind === 'number') {
    return { id, type: 'number_input', text: d.text.trim(), answer: Number(d.answer.trim()), ...extra, lineId, createdAt: at }
  }
  const answer = d.answer.trim()
  const wrongs = d.wrongs.map((w) => w.trim()).filter((w) => w !== '')
  return { id, type: 'choice', text: d.text.trim(), choices: [answer, ...wrongs], answer, ...extra, lineId, createdAt: at }
}

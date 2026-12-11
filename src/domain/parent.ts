// 保護者画面の 計算（パスコード・表）。設計メモ docs/specs/2026-12-11-parent-screen-design.md
import { generateQuestion } from '../generators'
import type { Draft } from './customLines'
import { answerLabel } from './quiz'
import { createRng, type Rng } from './random'
import { rubyPlain } from './ruby'
import { totalStars } from './stars'
import type { CustomQuestion, Line, Question, SaveData, Station } from './types'
import { isStationUnlocked } from './unlock'

export type Passcode = { a: number; b: number }

/** 6〜9 の 2 数の かけ算 */
export function makePasscode(rng: Rng): Passcode {
  const pick = () => 6 + Math.floor(rng() * 4)
  return { a: pick(), b: pick() }
}

export function checkPasscode(p: Passcode, input: string): boolean {
  return /^\d+$/.test(input) && Number(input) === p.a * p.b
}

// ---- 表の計算 ----

export type Tally = { correct: number; wrong: number }

/** 正答率（0〜1）。答えが 0 回なら null */
export function rate(s: Tally | undefined): number | null {
  if (!s) return null
  const n = s.correct + s.wrong
  return n === 0 ? null : s.correct / n
}

export type StatusStation = { stationId: string; name: string; stars: number; plays: number; rate: number | null; unlocked: boolean }
export type StatusRow = { lineId: string; name: string; stations: StatusStation[] }

export function statusRows(save: SaveData, lines: readonly Line[]): StatusRow[] {
  const total = totalStars(save, lines)
  return lines.map((l) => ({
    lineId: l.lineId,
    name: l.name,
    stations: l.stations.map((s, i) => {
      const ss = save.stationStats[s.stationId]
      return {
        stationId: s.stationId,
        name: s.name,
        stars: save.stars[s.stationId] ?? 0,
        plays: ss?.plays ?? 0,
        rate: rate(ss),
        unlocked: isStationUnlocked(l, i, save, total),
      }
    }),
  }))
}

export type StatKey = { kind: 'question'; id: string } | { kind: 'gen'; stationId: string; templateId: string }

/** `gen:<stationId>:<templateId>`（templateId には `:` が入ることがある）か 問題の ID */
export function parseStatKey(key: string): StatKey {
  if (key.startsWith('gen:')) {
    const rest = key.slice(4)
    const i = rest.indexOf(':')
    if (i > 0) return { kind: 'gen', stationId: rest.slice(0, i), templateId: rest.slice(i + 1) }
  }
  return { kind: 'question', id: key }
}

/** 自動で作る駅の 例題（種類ごとに 最初の 1 つ。見つかった順） */
export function templateExamples(station: Station, tries = 300): { templateId: string; question: Question }[] {
  if (station.source.kind !== 'generator') return []
  const out = new Map<string, Question>()
  for (const rule of station.source.rules) {
    for (let seed = 1; seed <= tries; seed++) {
      const g = generateQuestion(rule, createRng(seed), `example.${seed}`)
      if (!out.has(g.templateId)) out.set(g.templateId, g.question)
    }
  }
  return [...out].map(([templateId, question]) => ({ templateId, question }))
}

/** 保護者画面で 見せる 問題の 1 行（ふりがなは 外す） */
export function questionLabel(q: Question): string {
  const text = rubyPlain(q.text)
  return q.type === 'choice' && q.display ? `${text}「${rubyPlain(q.display)}」` : text
}

export type WeakItem = { statKey: string; correct: number; wrong: number; rate: number; label: string; stationName?: string; hideableId?: string }

/** 3 回以上 答えたものを まちがいの割合が高い順（同じなら 回数が多い順） */
export function weakList(save: SaveData, lines: readonly Line[], questions: Readonly<Record<string, Question>>, limit = 20): WeakItem[] {
  const stations = lines.flatMap((l) => l.stations)
  const byId = new Map(stations.map((s) => [s.stationId, s]))
  const examples = new Map<string, Map<string, Question>>()
  const exampleOf = (st: Station, templateId: string) => {
    if (!examples.has(st.stationId)) examples.set(st.stationId, new Map(templateExamples(st).map((e) => [e.templateId, e.question])))
    return examples.get(st.stationId)!.get(templateId)
  }
  const items: WeakItem[] = []
  for (const [statKey, s] of Object.entries(save.stats)) {
    const n = s.correct + s.wrong
    if (n < 3) continue
    const base = { statKey, correct: s.correct, wrong: s.wrong, rate: s.correct / n }
    const k = parseStatKey(statKey)
    if (k.kind === 'question') {
      const q = questions[k.id]
      if (!q) continue
      const st = stations.find((x) => x.source.kind === 'list' && x.source.questionIds.includes(k.id))
      items.push({ ...base, label: questionLabel(q), stationName: st?.name, hideableId: k.id })
    } else {
      const st = byId.get(k.stationId)
      const ex = st ? exampleOf(st, k.templateId) : undefined
      items.push({ ...base, label: ex ? questionLabel(ex) : k.templateId, stationName: st?.name })
    }
  }
  items.sort((a, b) => a.rate - b.rate || b.correct + b.wrong - (a.correct + a.wrong))
  return items.slice(0, limit)
}

export type QuestionRow = { id: string; text: string; answer: string; rate: number | null; hidden: boolean }

/** list の駅の 問題の表と、出せる問題の数 */
export function questionRows(station: Station, save: SaveData, questions: Readonly<Record<string, Question>>): { available: number; rows: QuestionRow[] } {
  if (station.source.kind !== 'list') return { available: 0, rows: [] }
  const hidden = new Set(save.hiddenQuestionIds)
  const rows = station.source.questionIds
    .filter((id) => questions[id])
    .map((id) => {
      const q = questions[id]
      const answer = q.type === 'map_tap' ? '' : rubyPlain(answerLabel(q))
      return { id, text: questionLabel(q), answer, rate: rate(save.stats[id]), hidden: hidden.has(id) }
    })
  return { available: rows.filter((r) => !r.hidden).length, rows }
}

export function questionToDraft(q: CustomQuestion): Draft {
  const explanation = q.explanation ?? ''
  if (q.type === 'number_input') return { kind: 'number', text: q.text, answer: String(q.answer), explanation }
  return { kind: 'choice', text: q.text, answer: q.answer, wrongs: q.choices.filter((c) => c !== q.answer), explanation }
}

import { isMapTapCorrect, mapTargetLabel } from '../data/prefectures'
import { generateQuestion } from '../generators'
import { pick, sample, shuffle, type Rng } from './random'
import type { Line, Question, QuizItem, SaveData, Station } from './types'
import { isStationUnlocked } from './unlock'

export type QuizContext = {
  save: SaveData
  rng: Rng
  questions: Readonly<Record<string, Question>>
  lines: readonly Line[]
  totalStars: number
}

const MAX_REDRAW = 20

function listIds(station: Station, ctx: QuizContext): string[] {
  if (station.source.kind !== 'list') return []
  const hidden = new Set(ctx.save.hiddenQuestionIds)
  return station.source.questionIds.filter((id) => !hidden.has(id) && ctx.questions[id] !== undefined)
}

/** ミックスの駅が混ぜる駅：stationIds で明示した駅 ＋ lineIds の路線の開いている駅（mixed の駅は除く） */
export function resolveMixedCandidates(station: Station, ctx: QuizContext): Station[] {
  const src = station.source
  if (src.kind !== 'mixed') return []
  const out: Station[] = []
  if (src.stationIds) {
    const all = new Map(ctx.lines.flatMap((l) => l.stations.map((s) => [s.stationId, s] as const)))
    for (const id of src.stationIds) {
      const s = all.get(id)
      if (s && s.source.kind !== 'mixed') out.push(s)
    }
  }
  if (src.lineIds) {
    for (const line of ctx.lines) {
      if (!src.lineIds.includes(line.lineId)) continue
      const open = line.stations.filter(
        (s, i) => s.source.kind !== 'mixed' && isStationUnlocked(line, i, ctx.save, ctx.totalStars),
      )
      out.push(...(src.range === 'upper-half' ? open.slice(-Math.ceil(open.length / 2)) : open))
    }
  }
  return out
}

export function availableCount(station: Station, ctx: QuizContext): number {
  switch (station.source.kind) {
    case 'list':
      return listIds(station, ctx).length
    case 'generator':
      return station.source.rules.length > 0 ? Infinity : 0
    case 'mixed':
      return resolveMixedCandidates(station, ctx).reduce((sum, s) => sum + availableCount(s, ctx), 0)
  }
}

/** 出題元 source から 1 問つくる。list は使った ID を避ける。作れなければ null */
function oneItem(source: Station, ctx: QuizContext, id: string, usedIds: Set<string>): QuizItem | null {
  if (source.source.kind === 'list') {
    const ids = listIds(source, ctx).filter((q) => !usedIds.has(q))
    if (ids.length === 0) return null
    const qid = pick(ctx.rng, ids)
    usedIds.add(qid)
    return { question: ctx.questions[qid], statKey: qid, sourceStationId: source.stationId }
  }
  if (source.source.kind === 'generator') {
    const g = generateQuestion(pick(ctx.rng, source.source.rules), ctx.rng, id)
    return { question: g.question, statKey: `gen:${source.stationId}:${g.templateId}`, sourceStationId: source.stationId, theme: g.theme }
  }
  return null
}

/** 同じ回で 重ならないように比べる鍵：地図は 答えの県・地方、形は その県、ほかは 問題文と大きく出す字 */
function sameKey(q: Question): string {
  switch (q.type) {
    case 'map_tap':
      return `map:${q.target}`
    case 'shape_choice':
      return `shape:${q.shapeOf}`
    case 'choice':
      return `text:${q.text}|${q.display ?? ''}`
    case 'number_input':
      return `text:${q.text}`
  }
}

/** 特別路線の えらぶ もんだいは 書いた順（せいかいが先）のままだと 答えが分かるので、出すたびに まぜる */
function mixCustomChoices(q: Question, rng: Rng): Question {
  if (q.type !== 'choice' || !q.id.startsWith('custom-q-')) return q
  return { ...q, choices: shuffle(rng, q.choices) }
}

export function buildQuiz(station: Station, ctx: QuizContext): QuizItem[] {
  const n = Math.min(ctx.save.settings.questionsPerStation, availableCount(station, ctx))
  const source = station.source
  if (source.kind === 'list') {
    return sample(ctx.rng, listIds(station, ctx), n).map((id) => ({
      question: mixCustomChoices(ctx.questions[id], ctx.rng),
      statKey: id,
      sourceStationId: station.stationId,
    }))
  }

  // generator と mixed：1 問ずつ作り、同じ問題（sameKey）が重ならないよう引き直す。
  // 好きな ものの 話は、前の 問題と 同じ テーマに ならないようにも 引き直す（第9段階）
  const candidates = source.kind === 'generator' ? [station] : resolveMixedCandidates(station, ctx)
  const usedIds = new Set<string>()
  const seenText = new Set<string>()
  const items: QuizItem[] = []
  for (let i = 0; i < n; i++) {
    const id = `${station.stationId}#${i}`
    let item: QuizItem | null = null
    for (let r = 0; r <= MAX_REDRAW; r++) {
      const usable = candidates.filter((c) => c.source.kind !== 'list' || listIds(c, ctx).some((q) => !usedIds.has(q)))
      if (usable.length === 0) break
      const next = oneItem(pick(ctx.rng, usable), ctx, id, usedIds)
      if (!next) continue
      item = next
      const sameTheme = next.theme !== undefined && next.theme === items[items.length - 1]?.theme
      if (!seenText.has(sameKey(next.question)) && !sameTheme) break
    }
    if (!item) break
    seenText.add(sameKey(item.question))
    items.push(item)
  }
  return items
}

export function isCorrect(question: Question, given: string): boolean {
  switch (question.type) {
    case 'choice':
    case 'shape_choice':
      return given === question.answer
    case 'number_input':
      return /^\d+$/.test(given) && Number(given) === question.answer
    case 'map_tap':
      return isMapTapCorrect(question.target, given)
  }
}

/** 不正解のときに見せる・読む 答え */
export function answerLabel(q: Question): string {
  switch (q.type) {
    case 'choice':
    case 'shape_choice':
      return q.answer
    case 'number_input':
      return String(q.answer)
    case 'map_tap':
      return mapTargetLabel(q.target)
  }
}

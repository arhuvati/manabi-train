import { resetProgress } from '../domain/backup'
import { isCorrect } from '../domain/quiz'
import { recordAnswer, recordStationResult } from '../domain/save'
import { starsFor } from '../domain/stars'
import type { CustomLine, CustomQuestion, QuizItem, SaveData, Stars } from '../domain/types'

export type Screen =
  | { name: 'start' }
  | { name: 'home' }
  | { name: 'line'; lineId: string; focusStationId?: string }
  | { name: 'quiz' }
  | { name: 'result' }
  | { name: 'collection' }
  | { name: 'make' }
  | { name: 'passcode' }
  | { name: 'parent' }

export type AnswerRecord = { given: string; correct: boolean }

export type Session = {
  lineId: string
  stationId: string
  items: QuizItem[]
  index: number
  answers: AnswerRecord[]
  practice: boolean
}

export type ResultInfo = {
  lineId: string
  stationId: string
  correct: number
  total: number
  stars: Stars
  bestBefore: Stars
  practice: boolean
  wrongItems: QuizItem[]
  /** 駅が終わる前の ★（なかま・新幹線の駅が増えたかを リザルトで比べる） */
  starsBefore: Record<string, Stars>
}

export type AppState = { screen: Screen; save: SaveData; session: Session | null; result: ResultInfo | null }

export type Action =
  | { type: 'start' }
  | { type: 'goHome' }
  | { type: 'openLine'; lineId: string; focusStationId?: string }
  | { type: 'startQuiz'; lineId: string; stationId: string; items: QuizItem[]; practice: boolean }
  | { type: 'answer'; given: string; at: string }
  | { type: 'next' }
  | { type: 'toggleAutoSpeak' }
  | { type: 'selectTrain'; id: string }
  | { type: 'openCollection' }
  | { type: 'openMake' }
  | { type: 'addCustomLine'; line: CustomLine }
  | { type: 'addCustomQuestion'; question: CustomQuestion }
  | { type: 'nameCustomStation'; lineId: string; n: number; name: string }
  // 保護者画面
  | { type: 'openPasscode' }
  | { type: 'openParent' }
  | { type: 'setQuestionHidden'; id: string; hidden: boolean }
  | { type: 'setUnlockedUpTo'; lineId: string; n: number }
  | { type: 'setSettings'; settings: Partial<SaveData['settings']> }
  | { type: 'replaceSave'; save: SaveData }
  | { type: 'resetProgress' }
  | { type: 'updateCustomLine'; lineId: string; patch: Partial<Pick<CustomLine, 'name' | 'color' | 'solver'>> }
  | { type: 'deleteCustomLine'; lineId: string }
  | { type: 'updateCustomQuestion'; question: CustomQuestion }
  | { type: 'deleteCustomQuestion'; id: string }

export function initialState(save: SaveData): AppState {
  return { screen: { name: 'start' }, save, session: null, result: null }
}

export function reducer(state: AppState, action: Action): AppState {
  switch (action.type) {
    case 'start':
    case 'goHome':
      return { ...state, screen: { name: 'home' }, session: null }
    case 'openLine':
      return {
        ...state,
        screen: action.focusStationId
          ? { name: 'line', lineId: action.lineId, focusStationId: action.focusStationId }
          : { name: 'line', lineId: action.lineId },
        session: null,
      }
    case 'startQuiz':
      return {
        ...state,
        screen: { name: 'quiz' },
        session: { lineId: action.lineId, stationId: action.stationId, items: action.items, index: 0, answers: [], practice: action.practice },
        result: null,
      }
    case 'answer': {
      const s = state.session
      if (!s || s.answers.length > s.index) return state
      const item = s.items[s.index]
      const correct = isCorrect(item.question, action.given)
      return {
        ...state,
        session: { ...s, answers: [...s.answers, { given: action.given, correct }] },
        save: recordAnswer(state.save, { at: action.at, stationId: s.stationId, statKey: item.statKey, correct, practice: s.practice }),
      }
    }
    case 'next': {
      const s = state.session
      if (!s || s.answers.length <= s.index) return state
      if (s.index + 1 < s.items.length) return { ...state, session: { ...s, index: s.index + 1 } }
      return finish(state, s)
    }
    case 'selectTrain':
      return { ...state, save: { ...state.save, selectedTrainId: action.id } }
    case 'openCollection':
      return { ...state, screen: { name: 'collection' }, session: null }
    case 'openMake':
      return { ...state, screen: { name: 'make' }, session: null }
    case 'addCustomLine':
      return { ...state, save: { ...state.save, customLines: [...state.save.customLines, action.line] } }
    case 'addCustomQuestion':
      return { ...state, save: { ...state.save, customQuestions: [...state.save.customQuestions, action.question] } }
    case 'nameCustomStation': {
      const customLines = state.save.customLines.map((l) => {
        if (l.lineId !== action.lineId || action.n < 1) return l
        const names = Array.from({ length: Math.max(l.stationNames.length, action.n) }, (_, i) => l.stationNames[i] ?? '')
        names[action.n - 1] = action.name
        return { ...l, stationNames: names }
      })
      return { ...state, save: { ...state.save, customLines } }
    }
    case 'openPasscode':
      return { ...state, screen: { name: 'passcode' }, session: null }
    case 'openParent':
      return { ...state, screen: { name: 'parent' }, session: null }
    case 'setQuestionHidden': {
      const rest = state.save.hiddenQuestionIds.filter((id) => id !== action.id)
      return { ...state, save: { ...state.save, hiddenQuestionIds: action.hidden ? [...rest, action.id] : rest } }
    }
    case 'setUnlockedUpTo': {
      const { [action.lineId]: _old, ...rest } = state.save.unlockedUpTo
      const unlockedUpTo = action.n > 0 ? { ...rest, [action.lineId]: action.n } : rest
      return { ...state, save: { ...state.save, unlockedUpTo } }
    }
    case 'setSettings':
      return { ...state, save: { ...state.save, settings: { ...state.save.settings, ...action.settings } } }
    case 'replaceSave':
      return { ...state, save: action.save, screen: { name: 'home' }, session: null, result: null }
    case 'resetProgress':
      return { ...state, save: resetProgress(state.save) }
    case 'updateCustomLine':
      return {
        ...state,
        save: { ...state.save, customLines: state.save.customLines.map((l) => (l.lineId === action.lineId ? { ...l, ...action.patch } : l)) },
      }
    case 'deleteCustomLine':
      return { ...state, save: deleteLine(state.save, action.lineId) }
    case 'updateCustomQuestion':
      return {
        ...state,
        save: { ...state.save, customQuestions: state.save.customQuestions.map((q) => (q.id === action.question.id ? action.question : q)) },
      }
    case 'deleteCustomQuestion':
      return {
        ...state,
        save: {
          ...state.save,
          customQuestions: state.save.customQuestions.filter((q) => q.id !== action.id),
          hiddenQuestionIds: state.save.hiddenQuestionIds.filter((id) => id !== action.id),
        },
      }
    case 'toggleAutoSpeak':
      return { ...state, save: { ...state.save, settings: { ...state.save.settings, autoSpeak: !state.save.settings.autoSpeak } } }
  }
}

function finish(state: AppState, s: Session): AppState {
  const correct = s.answers.filter((a) => a.correct).length
  const total = s.items.length
  const stars = starsFor(correct, total)
  const bestBefore = state.save.stars[s.stationId] ?? 0
  const save = s.practice ? state.save : recordStationResult(state.save, s.stationId, stars)
  return {
    ...state,
    save,
    screen: { name: 'result' },
    session: null,
    result: {
      lineId: s.lineId,
      stationId: s.stationId,
      correct,
      total,
      stars,
      bestBefore,
      practice: s.practice,
      wrongItems: s.items.filter((_, i) => !s.answers[i].correct),
      starsBefore: state.save.stars,
    },
  }
}

/** 特別路線と その問題・★・駅の記録・出さないの ID・駅の開放を消す（ほかの路線は そのまま） */
function deleteLine(save: SaveData, lineId: string): SaveData {
  const removedIds = new Set(save.customQuestions.filter((q) => q.lineId === lineId).map((q) => q.id))
  const ofLine = (stationId: string) => stationId.startsWith(`${lineId}.`)
  const keep = <T,>(rec: Record<string, T>) => Object.fromEntries(Object.entries(rec).filter(([k]) => !ofLine(k)))
  const { [lineId]: _old, ...unlockedUpTo } = save.unlockedUpTo
  return {
    ...save,
    customLines: save.customLines.filter((l) => l.lineId !== lineId),
    customQuestions: save.customQuestions.filter((q) => q.lineId !== lineId),
    stars: keep(save.stars),
    stationStats: keep(save.stationStats),
    hiddenQuestionIds: save.hiddenQuestionIds.filter((id) => !removedIds.has(id)),
    unlockedUpTo,
  }
}

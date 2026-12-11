import type { AttemptLog, CustomLine, CustomQuestion, SaveData, Stars, StationStat } from './types'

export const SAVE_KEY = 'manabi.v1'
export const BROKEN_KEY = 'manabi.v1.broken'
export const MAX_ATTEMPTS = 500

export type KeyValueStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

export function createInitialSave(): SaveData {
  return {
    version: 1,
    stars: {},
    attempts: [],
    stats: {},
    hiddenQuestionIds: [],
    customLines: [],
    customQuestions: [],
    unlockedUpTo: {},
    selectedTrainId: 'futsu',
    settings: { questionsPerStation: 5, autoSpeak: true, sound: true },
    stationStats: {},
  }
}

// ---- 検証（ライブラリなしの手書きチェック） ----

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)
const isStr = (v: unknown): v is string => typeof v === 'string'
const isBool = (v: unknown): v is boolean => typeof v === 'boolean'
const isNonNegInt = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0
const isStars = (v: unknown): v is Stars => v === 0 || v === 1 || v === 2 || v === 3
const isRecordOf = <T>(v: unknown, check: (x: unknown) => x is T): v is Record<string, T> =>
  isObj(v) && Object.values(v).every(check)
const isArrayOf = <T>(v: unknown, check: (x: unknown) => x is T): v is T[] => Array.isArray(v) && v.every(check)

const isAttempt = (v: unknown): v is AttemptLog =>
  isObj(v) && isStr(v.at) && isStr(v.stationId) && isStr(v.statKey) && isBool(v.correct) && isBool(v.practice)

const isStat = (v: unknown): v is { correct: number; wrong: number } =>
  isObj(v) && isNonNegInt(v.correct) && isNonNegInt(v.wrong)

const isStationStat = (v: unknown): v is StationStat =>
  isObj(v) && isNonNegInt(v.plays) && isNonNegInt(v.correct) && isNonNegInt(v.wrong)

const isCustomLine = (v: unknown): v is CustomLine =>
  isObj(v) &&
  isStr(v.lineId) &&
  isStr(v.name) &&
  isStr(v.color) &&
  (v.solver === 'child' || v.solver === 'adult') &&
  isArrayOf(v.stationNames, isStr)

const isCustomQuestion = (v: unknown): v is CustomQuestion => {
  if (!isObj(v) || !isStr(v.id) || !isStr(v.text) || !isStr(v.lineId) || !isStr(v.createdAt)) return false
  // 答えられない 問題（選択肢が 1 つ以下・答えが 選択肢にない）は こわれた データ
  if (v.type === 'choice') return isArrayOf(v.choices, isStr) && v.choices.length >= 2 && isStr(v.answer) && v.choices.includes(v.answer)
  if (v.type === 'number_input') return typeof v.answer === 'number'
  return false
}

const isSettings = (v: unknown): v is SaveData['settings'] =>
  isObj(v) &&
  (v.questionsPerStation === 3 || v.questionsPerStation === 5 || v.questionsPerStation === 7) &&
  isBool(v.autoSpeak) &&
  isBool(v.sound)

/** 正しいセーブデータなら返す。不正なら null。将来 version を上げるときはここで移行する */
export function parseSave(input: unknown): SaveData | null {
  if (!isObj(input) || input.version !== 1) return null
  // 第7段階より前の セーブには stationStats がない
  const raw: Obj = input.stationStats === undefined ? { ...input, stationStats: {} } : input
  const ok =
    isRecordOf(raw.stars, isStars) &&
    isArrayOf(raw.attempts, isAttempt) &&
    isRecordOf(raw.stats, isStat) &&
    isArrayOf(raw.hiddenQuestionIds, isStr) &&
    isArrayOf(raw.customLines, isCustomLine) &&
    isArrayOf(raw.customQuestions, isCustomQuestion) &&
    isRecordOf(raw.unlockedUpTo, isNonNegInt) &&
    isStr(raw.selectedTrainId) &&
    isSettings(raw.settings) &&
    isRecordOf(raw.stationStats, isStationStat)
  return ok ? (raw as SaveData) : null
}

// ---- 読み書き ----

export function loadSave(storage: KeyValueStorage): SaveData {
  let text: string | null
  try {
    text = storage.getItem(SAVE_KEY)
  } catch {
    return createInitialSave()
  }
  if (text === null) return createInitialSave()
  let parsed: SaveData | null = null
  try {
    parsed = parseSave(JSON.parse(text))
  } catch {
    parsed = null
  }
  if (parsed) return parsed
  try {
    storage.setItem(BROKEN_KEY, text)
    storage.removeItem(SAVE_KEY)
  } catch {
    // 退避できなくても遊べるようにする
  }
  return createInitialSave()
}

export function writeSave(storage: KeyValueStorage, save: SaveData): boolean {
  try {
    storage.setItem(SAVE_KEY, JSON.stringify(save))
    return true
  } catch {
    return false
  }
}

// ---- 記録 ----

export function recordAnswer(save: SaveData, log: AttemptLog): SaveData {
  const prev = save.stats[log.statKey] ?? { correct: 0, wrong: 0 }
  const stat = log.correct ? { ...prev, correct: prev.correct + 1 } : { ...prev, wrong: prev.wrong + 1 }
  const next = {
    ...save,
    attempts: [...save.attempts, log].slice(-MAX_ATTEMPTS),
    stats: { ...save.stats, [log.statKey]: stat },
  }
  if (log.practice) return next
  const ss = stationStat(save, log.stationId)
  const updated = log.correct ? { ...ss, correct: ss.correct + 1 } : { ...ss, wrong: ss.wrong + 1 }
  return { ...next, stationStats: { ...save.stationStats, [log.stationId]: updated } }
}

function stationStat(save: SaveData, stationId: string): StationStat {
  return save.stationStats[stationId] ?? { plays: 0, correct: 0, wrong: 0 }
}

export function recordStationResult(save: SaveData, stationId: string, stars: Stars): SaveData {
  const best = Math.max(save.stars[stationId] ?? 0, stars) as Stars
  const ss = stationStat(save, stationId)
  return {
    ...save,
    stars: { ...save.stars, [stationId]: best },
    stationStats: { ...save.stationStats, [stationId]: { ...ss, plays: ss.plays + 1 } },
  }
}

// 設計書 docs/design.md 7章のデータ構造

export type SubjectId = 'math' | 'japanese' | 'japan-map' | 'mix'

export type Area = {
  areaId: string
  name: string
  lines: Line[]
}

export type Line = {
  lineId: string
  name: string
  nameKana: string
  kind: 'local' | 'rapid' | 'shinkansen' | 'custom'
  subject: SubjectId | 'custom'
  color: string
  solver?: 'child' | 'adult'
  stations: Station[]
}

export type StationSource =
  | { kind: 'list'; questionIds: string[] }
  | { kind: 'generator'; rules: GeneratorRule[] }
  | { kind: 'mixed'; stationIds?: string[]; lineIds?: string[]; range: 'all' | 'upper-half' }

export type Station = {
  stationId: string
  name: string
  nameKana: string
  topic: string
  minTotalStars?: number
  source: StationSource
}

export type ChoiceQuestion = {
  id: string
  type: 'choice'
  text: string
  display?: string
  speakText?: string
  choices: string[]
  answer: string
  explanation?: string
}
export type MapTapQuestion = {
  id: string
  type: 'map_tap'
  text: string
  speakText?: string
  mapId: 'japan'
  target: string
  zoomTo?: string
  /** しゅつどうする車の絵文字（正解のとき その県へ出す） */
  vehicle?: string
  /** 正解のときの ひとこと（けしとめた！ など） */
  successText?: string
  explanation?: string
}
export type ShapeChoiceQuestion = {
  id: string
  type: 'shape_choice'
  text: string
  mapId: 'japan'
  shapeOf: string
  speakText?: string
  choices: string[]
  answer: string
  explanation?: string
}
export type NumberInputQuestion = {
  id: string
  type: 'number_input'
  text: string
  speakText?: string
  answer: number
  explanation?: string
}
export type Question = ChoiceQuestion | MapTapQuestion | ShapeChoiceQuestion | NumberInputQuestion

/** 地図の問題で しゅつどうする はたらく くるま（src/data/vehicles.ts） */
export type VehicleId = 'fire' | 'ladder' | 'ambulance' | 'police' | 'digger' | 'crane'

/** 子どもの 好きな もの（第9段階）。train は 新幹線・電車 */
export type Theme = 'train' | 'work' | 'soccer' | 'baseball' | 'dino' | 'bug'

export type GeneratorRule =
  | {
      kind: 'add'
      a: [number, number]
      b: [number, number]
      sumMax: number
      carry: 'none' | 'required' | 'any'
      input: 'choice' | 'number'
      /** 3 問に 1 問くらい 好きな ものの 話に する（第9段階） */
      themed?: boolean
    }
  | {
      kind: 'sub'
      a: [number, number]
      b: [number, number]
      borrow: 'none' | 'required' | 'any'
      input: 'choice' | 'number'
      themed?: boolean
    }
  | { kind: 'missing'; max: number; themed?: boolean }
  | { kind: 'sequence'; steps: number[]; startMax: number; themed?: boolean }
  | { kind: 'story'; tags: string[] }
  | { kind: 'kana-to-katakana'; set: 'basic' | 'extended' }
  | { kind: 'katakana-word'; categories: string[] }
  | { kind: 'kanji-reading'; group: string }
  | { kind: 'kanji-word'; categories: string[] }
  | { kind: 'map-region'; vehicle?: VehicleId }
  | { kind: 'map-pref'; regions?: string[]; prefIds?: string[]; vehicle?: VehicleId; themed?: boolean }
  | { kind: 'map-shape'; prefIds?: string[] }

export type CustomLine = {
  lineId: string
  name: string
  color: string
  solver: 'child' | 'adult'
  stationNames: string[]
}

export type CustomQuestion = (ChoiceQuestion | NumberInputQuestion) & {
  lineId: string
  createdAt: string
}

export type AttemptLog = {
  at: string
  stationId: string
  statKey: string
  correct: boolean
  practice: boolean
}

export type Stars = 0 | 1 | 2 | 3

/** 駅ごとの 本番の記録（練習は数えない） */
export type StationStat = { plays: number; correct: number; wrong: number }

export type SaveData = {
  version: 1
  stars: Record<string, Stars>
  attempts: AttemptLog[]
  stats: Record<string, { correct: number; wrong: number }>
  hiddenQuestionIds: string[]
  customLines: CustomLine[]
  customQuestions: CustomQuestion[]
  unlockedUpTo: Record<string, number>
  selectedTrainId: string
  settings: { questionsPerStation: 3 | 5 | 7; autoSpeak: boolean; sound: boolean }
  stationStats: Record<string, StationStat>
}

export type QuizItem = { question: Question; statKey: string; sourceStationId: string; theme?: Theme }

/** theme：好きな ものの 話に した ときの テーマ（同じ テーマを 続けない ために 使う） */
export type Generated = { question: Question; templateId: string; theme?: Theme }

// テスト専用の小さなデータづくり（本番コードからは使わない）
import type { Line, SaveData, Station } from './types'

export function createInitialSaveForTest(): SaveData {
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

/** 駅 ID が `${lineId}.1` 〜 `${lineId}.${count}` の路線 */
export function line(lineId: string, count: number, extra: Partial<Line> = {}, stationExtra: (i: number) => Partial<Station> = () => ({})): Line {
  return {
    lineId,
    name: lineId,
    nameKana: 'てすと',
    kind: 'local',
    subject: 'math',
    color: '#000000',
    stations: Array.from({ length: count }, (_, i) => ({
      stationId: `${lineId}.${i + 1}`,
      name: `駅${i + 1}`,
      nameKana: 'えき',
      topic: 'てすと',
      source: { kind: 'list', questionIds: [] },
      ...stationExtra(i),
    })),
    ...extra,
  }
}

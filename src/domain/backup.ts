// バックアップ（書き出し・読み込み）と 進捗リセット。設計メモ docs/specs/2026-12-11-parent-screen-design.md
import { createInitialSave, parseSave } from './save'
import type { SaveData } from './types'

const pad = (n: number, w: number) => String(n).padStart(w, '0')

/** manabi_backup_YYYYMMDD.json（端末の日付） */
export function backupFileName(d: Date): string {
  return `manabi_backup_${pad(d.getFullYear(), 4)}${pad(d.getMonth() + 1, 2)}${pad(d.getDate(), 2)}.json`
}

export function exportSave(save: SaveData): string {
  return JSON.stringify(save, null, 2)
}

/** 読めない・ちがうアプリの中身なら null（何も変えない） */
export function importSave(text: string): SaveData | null {
  try {
    return parseSave(JSON.parse(text))
  } catch {
    return null
  }
}

/** ★・記録・正答率・駅の開放・電車を 初期に戻す。特別路線・出さない・設定は 残す */
export function resetProgress(save: SaveData): SaveData {
  const init = createInitialSave()
  return {
    ...save,
    stars: init.stars,
    attempts: init.attempts,
    stats: init.stats,
    stationStats: init.stationStats,
    unlockedUpTo: init.unlockedUpTo,
    selectedTrainId: init.selectedTrainId,
  }
}

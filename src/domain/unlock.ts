import { totalStars } from './stars'
import type { Line, SaveData, Station } from './types'

/** 設計書 2-0 の解放ルール */
export function isStationUnlocked(line: Line, index: number, save: SaveData, totalStars: number): boolean {
  if (line.kind === 'custom') return true
  if ((save.unlockedUpTo[line.lineId] ?? 0) >= index + 1) return true
  const station = line.stations[index]
  if (!station) return false
  const prevOk = index === 0 || (save.stars[line.stations[index - 1].stationId] ?? 0) >= 1
  const starsOk = station.minTotalStars === undefined || totalStars >= station.minTotalStars
  return prevOk && starsOk
}

/** before では閉じていて after で開いた 新幹線の駅（解放の演出用）。ふつうの路線の「次の駅」は数えない */
export function newlyOpenedStations(before: SaveData, after: SaveData, lines: readonly Line[]): Station[] {
  const tb = totalStars(before, lines)
  const ta = totalStars(after, lines)
  return lines
    .filter((l) => l.kind === 'shinkansen')
    .flatMap((l) => l.stations.filter((_, i) => !isStationUnlocked(l, i, before, tb) && isStationUnlocked(l, i, after, ta)))
}

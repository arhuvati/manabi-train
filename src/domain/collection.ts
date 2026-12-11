// 電車・はたらく くるまが なかまに なっているかの判定
import { collectibles, DEFAULT_TRAIN_ID, type Collectible } from '../data/trains'
import { totalStars } from './stars'
import type { Line, SaveData, VehicleId } from './types'

/** その車が しゅつどうする駅（生成ルールに vehicle がある駅） */
export function vehicleStationIds(vehicle: VehicleId, lines: readonly Line[]): string[] {
  return lines.flatMap((l) =>
    l.stations
      .filter((s) => s.source.kind === 'generator' && s.source.rules.some((r) => 'vehicle' in r && r.vehicle === vehicle))
      .map((s) => s.stationId),
  )
}

export function isCollected(c: Collectible, save: SaveData, lines: readonly Line[], total = totalStars(save, lines)): boolean {
  if ('totalStars' in c.unlock) return total >= c.unlock.totalStars
  return vehicleStationIds(c.unlock.vehicle, lines).some((id) => (save.stars[id] ?? 0) >= 1)
}

/** before では まだで、after で なかまに なったもの（collectibles の順） */
export function newlyCollected(before: SaveData, after: SaveData, lines: readonly Line[]): Collectible[] {
  const tb = totalStars(before, lines)
  const ta = totalStars(after, lines)
  return collectibles.filter((c) => !isCollected(c, before, lines, tb) && isCollected(c, after, lines, ta))
}

/** 走らせる電車。知らない ID や まだ なかまでないときは ふつう でんしゃ */
export function selectedCollectible(save: SaveData, lines: readonly Line[]): Collectible {
  const c = collectibles.find((x) => x.id === save.selectedTrainId)
  if (c && isCollected(c, save, lines)) return c
  return collectibles.find((x) => x.id === DEFAULT_TRAIN_ID)!
}

// 電車コレクション（設計書 4章）。ID は一度決めたら変えない（save.selectedTrainId に入る）
import type { VehicleId } from '../domain/types'
import { vehicles } from './vehicles'

export type Collectible = {
  id: string
  kind: 'train' | 'vehicle'
  name: string
  /** 電車は ★の合計、はたらく くるまは その車が しゅつどうする駅で ★1 以上 */
  unlock: { totalStars: number } | { vehicle: VehicleId }
}

const train = (id: string, name: string, totalStars: number): Collectible => ({ id, kind: 'train', name, unlock: { totalStars } })
const vehicle = (v: VehicleId): Collectible => ({ id: `vehicle-${v}`, kind: 'vehicle', name: vehicles[v].name, unlock: { vehicle: v } })

export const DEFAULT_TRAIN_ID = 'futsu'

export const collectibles: readonly Collectible[] = [
  train('futsu', 'ふつう でんしゃ', 0),
  train('kaisoku', 'かいそく', 10),
  train('tokkyu', 'とっきゅう', 25),
  train('sl', 'SL', 45),
  train('shinkansen', 'しんかんせん', 70),
  train('kiiro', 'きいろい てんけんしゃ', 100),
  train('shindai', 'しんだい とっきゅう', 130),
  train('linear', 'リニア', 160),
  vehicle('fire'),
  vehicle('ladder'),
  vehicle('ambulance'),
  vehicle('police'),
  vehicle('digger'),
  vehicle('crane'),
]

import { describe, expect, test } from 'vitest'
import { builtInLines } from '../data/areas/kansai'
import { hasVehicleArt } from '../components/vehicleArtTable'
import { collectibles } from '../data/trains'
import { isCollected, newlyCollected, selectedCollectible, vehicleStationIds } from './collection'
import { createInitialSave } from './save'
import type { SaveData, Stars, VehicleId } from './types'

const byId = (id: string) => collectibles.find((c) => c.id === id)!
const withStars = (stars: Record<string, Stars>, base = createInitialSave()): SaveData => ({ ...base, stars: { ...base.stars, ...stars } })
const jr = builtInLines.find((l) => l.lineId === 'jr-kyoto')!
const nineStars = withStars(Object.fromEntries(jr.stations.slice(0, 3).map((s) => [s.stationId, 3 as Stars])))
const HOTARU = 'osaka-monorail.hotarugaike'

describe('collection', () => {
  test('電車の ID は重ならず、しきい値は 0 から 大きくなる順', () => {
    expect(new Set(collectibles.map((c) => c.id)).size).toBe(collectibles.length)
    const th = collectibles.flatMap((c) => ('totalStars' in c.unlock ? [c.unlock.totalStars] : []))
    expect(th[0]).toBe(0)
    for (let i = 1; i < th.length; i++) expect(th[i]).toBeGreaterThan(th[i - 1])
    expect(collectibles.map((c) => c.id)).toEqual([
      'futsu', 'kaisoku', 'tokkyu', 'sl', 'shinkansen', 'kiiro', 'shindai', 'linear',
      'vehicle-fire', 'vehicle-ladder', 'vehicle-ambulance', 'vehicle-police', 'vehicle-digger', 'vehicle-crane',
    ])
  })

  test('どの電車・車にも 絵がある', () => {
    for (const c of collectibles) expect(hasVehicleArt(c.id), c.id).toBe(true)
  })

  test('はたらく くるまは どれも 1 駅以上で しゅつどうする', () => {
    for (const v of ['fire', 'ladder', 'ambulance', 'police', 'digger', 'crane'] as VehicleId[]) {
      expect(vehicleStationIds(v, builtInLines).length, v).toBeGreaterThan(0)
    }
    expect(vehicleStationIds('fire', builtInLines)).toEqual([HOTARU, 'osaka-monorail.banpaku-kinen-koen'])
  })

  test('★の合計で電車が なかまに なる', () => {
    expect(isCollected(byId('futsu'), createInitialSave(), builtInLines)).toBe(true)
    expect(isCollected(byId('kaisoku'), nineStars, builtInLines)).toBe(false)
    expect(isCollected(byId('kaisoku'), withStars({ [HOTARU]: 1 }, nineStars), builtInLines)).toBe(true)
  })

  test('しょうぼうしゃは 蛍池で ★1 を とると なかま', () => {
    expect(isCollected(byId('vehicle-fire'), withStars({ [HOTARU]: 0 }), builtInLines)).toBe(false)
    expect(isCollected(byId('vehicle-fire'), withStars({ [HOTARU]: 1 }), builtInLines)).toBe(true)
  })

  test('newlyCollected は 増えたぶんだけ、同じ save なら 空', () => {
    const after = withStars({ [HOTARU]: 3 }, nineStars)
    expect(newlyCollected(nineStars, after, builtInLines).map((c) => c.id)).toEqual(['kaisoku', 'vehicle-fire'])
    expect(newlyCollected(after, after, builtInLines)).toEqual([])
  })

  test('selectedCollectible は 知らない ID・まだの車なら ふつう でんしゃ', () => {
    const pick = (id: string, save: SaveData) => selectedCollectible({ ...save, selectedTrainId: id }, builtInLines).id
    expect(pick('nozomi', createInitialSave())).toBe('futsu')
    expect(pick('vehicle-fire', withStars({ [HOTARU]: 0 }))).toBe('futsu')
    expect(pick('vehicle-fire', withStars({ [HOTARU]: 1 }))).toBe('vehicle-fire')
  })
})

import { describe, expect, test } from 'vitest'
import { builtInLines } from '../data/areas/kansai'
import { createInitialSave } from './save'
import type { SaveData, Stars } from './types'
import { isStationUnlocked, newlyOpenedStations } from './unlock'
import { createInitialSaveForTest, line } from './testFixtures'

const local = line('l', 3)
const shinkansen = line('s', 2, { kind: 'shinkansen', subject: 'mix' }, (i) => ({ minTotalStars: [10, 25][i] }))

describe('isStationUnlocked', () => {
  test('1駅目は最初から開いている', () => {
    expect(isStationUnlocked(local, 0, createInitialSaveForTest(), 0)).toBe(true)
  })

  test('2駅目は 1駅目が★0 なら閉じていて ★1 で開く', () => {
    const save = createInitialSaveForTest()
    expect(isStationUnlocked(local, 1, save, 0)).toBe(false)
    save.stars['l.1'] = 0
    expect(isStationUnlocked(local, 1, save, 0)).toBe(false)
    save.stars['l.1'] = 1
    expect(isStationUnlocked(local, 1, save, 1)).toBe(true)
  })

  test('unlockedUpTo=3 なら ★がなくても 1〜3駅目が開く', () => {
    const save = createInitialSaveForTest()
    save.unlockedUpTo = { l: 3 }
    expect([0, 1, 2].map((i) => isStationUnlocked(local, i, save, 0))).toEqual([true, true, true])
  })

  test('新幹線の1駅目は ★の合計 9 で閉じ 10 で開く', () => {
    const save = createInitialSaveForTest()
    expect(isStationUnlocked(shinkansen, 0, save, 9)).toBe(false)
    expect(isStationUnlocked(shinkansen, 0, save, 10)).toBe(true)
  })

  test('新幹線の2駅目は 前の駅★1 と 合計25 の両方が必要', () => {
    const save = createInitialSaveForTest()
    expect(isStationUnlocked(shinkansen, 1, save, 30)).toBe(false)
    save.stars['s.1'] = 1
    expect(isStationUnlocked(shinkansen, 1, save, 24)).toBe(false)
    expect(isStationUnlocked(shinkansen, 1, save, 25)).toBe(true)
  })

  test('unlockedUpTo は minTotalStars より優先する', () => {
    const save = createInitialSaveForTest()
    save.unlockedUpTo = { s: 2 }
    expect(isStationUnlocked(shinkansen, 1, save, 0)).toBe(true)
  })

  test('custom 路線の駅はいつも開いている', () => {
    const custom = line('c', 3, { kind: 'custom', solver: 'child' })
    expect(isStationUnlocked(custom, 2, createInitialSaveForTest(), 0)).toBe(true)
  })
})

describe('newlyOpenedStations', () => {
  const base = createInitialSave()
  const jr = builtInLines.find((l) => l.lineId === 'jr-kyoto')!
  const withStars = (s: SaveData, stars: Record<string, Stars>): SaveData => ({ ...s, stars: { ...s.stars, ...stars } })

  test('★の合計が 10 に とどいた回だけ 京都を返す', () => {
    const before = withStars(base, Object.fromEntries(jr.stations.slice(0, 3).map((s) => [s.stationId, 3 as Stars])))
    const after = withStars(before, { 'osaka-monorail.osaka-airport': 1 })
    expect(newlyOpenedStations(before, after, builtInLines).map((s) => s.stationId)).toEqual(['shinkansen.kyoto'])
    expect(newlyOpenedStations(after, after, builtInLines)).toEqual([])
  })

  test('ふつうの路線の 次の駅は 返さない', () => {
    const after = withStars(base, { [jr.stations[0].stationId]: 1 })
    expect(newlyOpenedStations(base, after, builtInLines)).toEqual([])
  })
})

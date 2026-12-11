import { expect, test } from 'vitest'
import { builtInLines } from './kansai'
import { kansaiRouteMap } from './kansaiMap'

const [vx, vy, vw, vh] = kansaiRouteMap.viewBox
const inside = ([x, y]: [number, number]) => x >= vx && y >= vy && x <= vx + vw && y <= vy + vh

test('どの路線にも 線がある、ラベルの駅は その路線の駅', () => {
  expect(kansaiRouteMap.routes.map((r) => r.lineId).sort()).toEqual(builtInLines.map((l) => l.lineId).sort())
  for (const r of kansaiRouteMap.routes) {
    const ids = new Set(builtInLines.find((l) => l.lineId === r.lineId)!.stations.map((s) => s.stationId))
    expect(r.points.length, r.lineId).toBeGreaterThanOrEqual(2)
    for (const p of r.points) expect(inside(p), r.lineId).toBe(true)
    expect(inside(r.buttonAt), r.lineId).toBe(true)
    for (const l of r.labels) {
      expect(ids.has(l.stationId), l.stationId).toBe(true)
      expect(inside(l.at), l.stationId).toBe(true)
    }
  }
})

test('新幹線は 6 駅すべてに ラベル', () => {
  const sk = kansaiRouteMap.routes.find((r) => r.lineId === 'shinkansen')!
  expect(sk.labels.map((l) => l.stationId)).toEqual(builtInLines.find((l) => l.lineId === 'shinkansen')!.stations.map((s) => s.stationId))
})

test('名前を出す駅：JR は 京都・高槻・大阪、阪急は 京都河原町・桂・高槻市・大阪梅田', () => {
  const labels = (lineId: string) => kansaiRouteMap.routes.find((r) => r.lineId === lineId)!.labels.map((l) => l.stationId)
  expect(labels('jr-kyoto')).toEqual(['jr-kyoto.kyoto', 'jr-kyoto.takatsuki', 'jr-kyoto.osaka'])
  expect(labels('hankyu-kyoto')).toEqual([
    'hankyu-kyoto.kyoto-kawaramachi',
    'hankyu-kyoto.katsura',
    'hankyu-kyoto.takatsukishi',
    'hankyu-kyoto.osaka-umeda',
  ])
})

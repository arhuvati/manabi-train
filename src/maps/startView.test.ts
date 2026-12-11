import { expect, test } from 'vitest'
import { prefectures } from '../data/prefectures'
import { japanMap } from './japanMap'
import { mapStartBox, pathSide, prefSide } from './startView'
import { pxPerUnit } from './viewport'

const screen = { width: 1000, height: 560 }
const boxes = new Map(japanMap.prefs.map((p) => [p.id, p.bbox]))

test('全国の問題でも、押す県は 24px 以上で見える', () => {
  for (const p of prefectures) {
    const view = mapStartBox({ target: p.prefId }, screen)
    const [x, y, w, h] = boxes.get(p.prefId)!
    // 細長い県（沖縄・長崎）もあるので、外接矩形ではなく 同じ面積の正方形の一辺で見る
    expect(prefSide(p.prefId) * pxPerUnit(view, screen), p.prefId).toBeGreaterThanOrEqual(24)
    // 県は 始めの範囲の中にある
    expect(x >= view[0] && y >= view[1] && x + w <= view[0] + view[2] && y + h <= view[1] + view[3], p.prefId).toBe(true)
  }
})

test('大きい県・地方の問題は 日本全体から、zoomTo があれば その地方から', () => {
  const whole = mapStartBox({ target: 'pref-01' }, screen)
  expect(whole[2]).toBeGreaterThan(japanMap.viewBox[2])
  expect(mapStartBox({ target: 'region-kinki' }, screen)).toEqual(whole)
  expect(mapStartBox({ target: 'pref-37', zoomTo: 'region-shikoku' }, screen)[2]).toBeLessThan(whole[2])
})

test('pathSide は 同じ面積の正方形の一辺（穴のない 複数の島は 足す）', () => {
  expect(pathSide('M0 0L10 0L10 10L0 10Z')).toBeCloseTo(10)
  expect(pathSide('M0 0L10 0L10 10L0 10ZM20 0L30 0L30 10L20 10Z')).toBeCloseTo(Math.sqrt(200))
})

test('地方の問題でも、押す県は 24px 以上で見える', () => {
  for (const p of prefectures) {
    const view = mapStartBox({ target: p.prefId, zoomTo: p.region }, screen)
    expect(prefSide(p.prefId) * pxPerUnit(view, screen), p.prefId).toBeGreaterThanOrEqual(24)
  }
})

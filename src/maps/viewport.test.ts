import { describe, expect, test } from 'vitest'
import { japanMap } from './japanMap'
import { clampTo, fitBox, isTap, panBy, pxPerUnit, zoomAt, type Box } from './viewport'
import { prefsOfRegion, regionBBox } from '../data/prefectures'

const screen = { width: 1000, height: 560 }
const contains = (o: Box, b: Box) => b[0] >= o[0] - 1e-9 && b[1] >= o[1] - 1e-9 && b[0] + b[2] <= o[0] + o[2] + 1e-9 && b[1] + b[3] <= o[1] + o[3] + 1e-9
const close = (a: number, b: number) => expect(Math.abs(a - b)).toBeLessThan(1e-6)

describe('viewport', () => {
  test('fitBox は target を含み 縦横比が画面と同じ', () => {
    for (const target of [[0, 0, 100, 10], [0, 0, 10, 100], [50, 50, 30, 30]] as Box[]) {
      const v = fitBox(target, screen)
      expect(contains(v, target)).toBe(true)
      close(v[2] / v[3], screen.width / screen.height)
      close(v[0] + v[2] / 2, target[0] + target[2] / 2)
      close(v[1] + v[3] / 2, target[1] + target[3] / 2)
    }
  })

  test('zoomAt は at を動かさない・limits を守る', () => {
    const v: Box = [0, 0, 100, 56]
    const z = zoomAt(v, 2, [30, 20], { min: 10, max: 200 })
    close(z[2], 50)
    close((30 - z[0]) / z[2], (30 - v[0]) / v[2])
    close((20 - z[1]) / z[3], (20 - v[1]) / v[3])
    expect(zoomAt(v, 100, [30, 20], { min: 10, max: 200 })[2]).toBe(10)
    expect(zoomAt(v, 0.01, [30, 20], { min: 10, max: 200 })[2]).toBe(200)
  })

  test('panBy は指と同じ向きに地図を動かす', () => {
    const v: Box = [0, 0, 100, 56]
    const p = panBy(v, 100, 50, screen)
    close(p[0], -10)
    close(p[1], -5)
    expect(p[2]).toBe(100)
  })

  test('clampTo は 真ん中が地図の外に出ない', () => {
    const world: Box = [0, 0, 500, 400]
    const c = clampTo([900, -500, 100, 56], world)
    expect(c[0] + c[2] / 2).toBe(500)
    expect(c[1] + c[3] / 2).toBe(0)
    expect(clampTo([10, 10, 100, 56], world)).toEqual([10, 10, 100, 56])
  })

  test('isTap は 10px 未満の動きだけ', () => {
    expect(isTap([0, 0], [3, 4])).toBe(true)
    expect(isTap([0, 0], [6, 8])).toBe(false)
  })

  test('地方に合わせると いちばん小さい県も 24px 以上', () => {
    const boxes = new Map(japanMap.prefs.map((p) => [p.id, p.bbox]))
    for (const r of ['region-kanto', 'region-kinki', 'region-shikoku', 'region-kyushu', 'region-chugoku']) {
      const v = fitBox(regionBBox(r), screen)
      const ppu = pxPerUnit(v, screen)
      for (const p of prefsOfRegion(r)) {
        const [, , w, h] = boxes.get(p.prefId)!
        expect(Math.min(w, h) * ppu, `${r} ${p.prefId}`).toBeGreaterThanOrEqual(24)
      }
    }
  })
})

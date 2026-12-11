import { expect, test } from 'vitest'
import { japanMap } from './japanMap'

const ids = Array.from({ length: 47 }, (_, i) => `pref-${String(i + 1).padStart(2, '0')}`)
const inside = (b: number[], o: number[]) => b[0] >= o[0] && b[1] >= o[1] && b[0] + b[2] <= o[0] + o[2] && b[1] + b[3] <= o[1] + o[3]

test('47 県があり ID は pref-01〜pref-47', () => {
  expect(japanMap.prefs.map((p) => p.id)).toEqual(ids)
})

test('d は M で始まり Z を含む、bbox は viewBox の中', () => {
  for (const p of japanMap.prefs) {
    expect(p.d, p.id).toMatch(/^M/)
    expect(p.d, p.id).toContain('Z')
    expect(p.bbox[2], p.id).toBeGreaterThan(0)
    expect(p.bbox[3], p.id).toBeGreaterThan(0)
    expect(inside(p.bbox, japanMap.viewBox), p.id).toBe(true)
  }
})

test('沖縄は枠の中、枠は viewBox の中', () => {
  const { x, y, w, h } = japanMap.inset
  const okinawa = japanMap.prefs.find((p) => p.id === 'pref-47')!
  expect(inside(okinawa.bbox, [x, y, w, h])).toBe(true)
  expect(inside([x, y, w, h], japanMap.viewBox)).toBe(true)
})

test('ファイルが 300KB 未満', () => {
  expect(JSON.stringify(japanMap).length).toBeLessThan(300_000)
})

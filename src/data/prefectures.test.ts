import { describe, expect, test } from 'vitest'
import { japanMap } from '../maps/japanMap'
import { isMapTapCorrect, mapTargetLabel, prefById, prefectures, prefsOfRegion, regionBBox, regions } from './prefectures'
import { hasBareKanji, isValidRuby, rubyReading } from '../domain/ruby'
import { vehicles } from './vehicles'
import { prefReadingsBefore, regionTriviaBefore, vehicleReadingsBefore } from './readingsBefore.fixture'

const HIRA = /^[ぁ-ゟー]+$/
const contains = (o: number[], b: number[]) => b[0] >= o[0] && b[1] >= o[1] && b[0] + b[2] <= o[0] + o[2] + 0.01 && b[1] + b[3] <= o[1] + o[3] + 0.01

describe('prefectures', () => {
  test('47 県・ID が地図と一致', () => {
    expect(prefectures.map((p) => p.prefId)).toEqual(japanMap.prefs.map((p) => p.id))
  })

  test('kana・capitalKana は ひらがな、name は漢字で終わる', () => {
    for (const p of prefectures) {
      expect(p.kana, p.prefId).toMatch(HIRA)
      expect(p.capitalKana, p.prefId).toMatch(HIRA)
      expect(p.name, p.prefId).toMatch(/[都道府県]$/)
    }
  })

  test('hint・trivia が全県にあり、hint に県名が入っていない', () => {
    for (const p of prefectures) {
      expect(p.hint.length, p.prefId).toBeGreaterThan(2)
      expect(p.trivia.length, p.prefId).toBeGreaterThan(8)
      const stem = p.kana.replace(/(けん|ふ|と)$/, '')
      expect(p.hint, p.prefId).not.toContain(stem)
    }
  })

  test('8 地方・どの県もどれかの地方、県の数が正しい', () => {
    expect(regions.map((r) => r.regionId)).toEqual([
      'region-hokkaido', 'region-tohoku', 'region-kanto', 'region-chubu', 'region-kinki', 'region-chugoku', 'region-shikoku', 'region-kyushu',
    ])
    const counts = regions.map((r) => prefsOfRegion(r.regionId).length)
    expect(counts).toEqual([1, 6, 7, 9, 7, 5, 4, 8])
    for (const r of regions) {
      expect(r.kana).toMatch(HIRA)
      expect(r.trivia.length).toBeGreaterThan(8)
    }
  })

  test('九州の範囲は沖縄を含む', () => {
    const okinawa = japanMap.prefs.find((p) => p.id === 'pref-47')!
    expect(contains(regionBBox('region-kyushu'), okinawa.bbox)).toBe(true)
  })

  test('isMapTapCorrect', () => {
    expect(isMapTapCorrect('pref-37', 'pref-37')).toBe(true)
    expect(isMapTapCorrect('pref-37', 'pref-38')).toBe(false)
    expect(isMapTapCorrect('region-shikoku', 'pref-38')).toBe(true)
    expect(isMapTapCorrect('region-shikoku', 'pref-27')).toBe(false)
    expect(isMapTapCorrect('region-shikoku', '')).toBe(false)
  })

  test('mapTargetLabel', () => {
    expect(mapTargetLabel('pref-37')).toBe('{香川県|かがわけん}')
    expect(mapTargetLabel('region-kinki')).toBe('{近畿地方|きんきちほう}')
    expect(prefById('pref-27')!.name).toBe('大阪府')
  })
})

describe('ふりがな（第6.5段階）', () => {
  const same = (s: string) => rubyReading(s).replace(/\s/g, '')
  const ok = (s: string) => isValidRuby(s) && !hasBareKanji(s)

  test('県と地方の 文は ぜんぶ ふりがな つき', () => {
    for (const p of prefectures) {
      expect(ok(p.hint), p.hint).toBe(true)
      expect(ok(p.trivia), p.trivia).toBe(true)
      expect(ok(mapTargetLabel(p.prefId)), p.prefId).toBe(true)
      expect(mapTargetLabel(p.prefId)).toBe(`{${p.name}|${p.kana}}`)
      expect(same(p.hint), p.prefId).toBe(prefReadingsBefore[p.prefId].hint.replace(/\s/g, ''))
      expect(same(p.trivia), p.prefId).toBe(prefReadingsBefore[p.prefId].trivia.replace(/\s/g, ''))
    }
    for (const r of regions) {
      expect(ok(r.trivia), r.trivia).toBe(true)
      expect(same(r.trivia), r.regionId).toBe(regionTriviaBefore[r.regionId].replace(/\s/g, ''))
      expect(mapTargetLabel(r.regionId)).toBe(`{${r.name}|${r.kana}}`)
    }
  })

  test('出動の 文は ぜんぶ ふりがな つき', () => {
    for (const [id, v] of Object.entries(vehicles)) {
      expect(ok(v.call('X')), id).toBe(true)
      expect(ok(v.done), id).toBe(true)
      expect(same(v.call('X')), id).toBe(vehicleReadingsBefore[id].call.replace('${p}', 'X').replace(/\s/g, ''))
      expect(same(v.done), id).toBe(vehicleReadingsBefore[id].done.replace(/\s/g, ''))
    }
  })
})

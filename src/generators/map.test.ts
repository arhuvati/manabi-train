import { describe, expect, test } from 'vitest'
import { hasBareKanji, isValidRuby } from '../domain/ruby'
import { prefById, prefectures, prefsOfRegion, regions } from '../data/prefectures'
import { vehicles } from '../data/vehicles'
import { createRng } from '../domain/random'
import type { GeneratorRule, MapTapQuestion, ShapeChoiceQuestion } from '../domain/types'
import { shinkansenStops } from '../data/shinkansenStops'
import { generateQuestion } from './index'

const EMOJI = /\p{Extended_Pictographic}/u

function tapOf(rule: GeneratorRule, seed: number) {
  const g = generateQuestion(rule, createRng(seed), 'x')
  if (g.question.type !== 'map_tap') throw new Error('not map_tap')
  return { q: g.question as MapTapQuestion, templateId: g.templateId }
}

describe('map-region', () => {
  test('8 地方のどれか、解説に うんちく、speakText に絵文字がない', () => {
    const ids = new Set(regions.map((r) => r.regionId))
    for (let seed = 1; seed <= 100; seed++) {
      const { q, templateId } = tapOf({ kind: 'map-region' }, seed)
      expect(ids.has(q.target as never)).toBe(true)
      expect(templateId).toBe(`map:${q.target}`)
      const r = regions.find((x) => x.regionId === q.target)!
      expect(q.text).toContain(r.kana)
      expect(q.explanation).toBe(r.trivia)
      expect(q.explanation!.split(r.kana).length - 1).toBe(1)
      expect(q.speakText).not.toMatch(EMOJI)
      expect(q.vehicle).toMatch(EMOJI)
    }
  })
})

describe('map-pref', () => {
  test('候補の中だけ、地方 1 つなら zoomTo がその地方', () => {
    const shikoku = new Set(prefsOfRegion('region-shikoku').map((p) => p.prefId))
    for (let seed = 1; seed <= 100; seed++) {
      const { q } = tapOf({ kind: 'map-pref', regions: ['region-shikoku'] }, seed)
      expect(shikoku.has(q.target)).toBe(true)
      expect(q.zoomTo).toBe('region-shikoku')
      const { q: q2 } = tapOf({ kind: 'map-pref', prefIds: ['pref-01', 'pref-47'] }, seed)
      expect(['pref-01', 'pref-47']).toContain(q2.target)
      expect(q2.zoomTo).toBeUndefined()
    }
    const all = new Set<string>()
    for (let seed = 1; seed <= 2000; seed++) all.add(tapOf({ kind: 'map-pref' }, seed).q.target)
    expect(all.size).toBe(47)
  })

  test('vehicle 指定どおりの絵文字と文、解説に うんちく', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const { q } = tapOf({ kind: 'map-pref', vehicle: 'police' }, seed)
      expect(q.vehicle).toBe(vehicles.police.emoji)
      expect(q.successText).toBe(vehicles.police.done)
      const p = prefById(q.target)!
      expect(q.text).toContain(p.kana)
      expect(q.explanation).toContain(p.trivia)
      expect(q.explanation).toContain(p.name)
      expect(q.speakText).not.toMatch(EMOJI)
    }
  })

  test('hint つきと なしの 両方が出る', () => {
    let withHint = 0
    for (let seed = 1; seed <= 200; seed++) {
      const { q } = tapOf({ kind: 'map-pref' }, seed)
      if (q.text.includes(prefById(q.target)!.hint)) withHint++
    }
    expect(withHint).toBeGreaterThan(50)
    expect(withHint).toBeLessThan(150)
  })
})

describe('map-shape', () => {
  test('4 択・正解を含む・同じ地方の誤答が 1 つ以上、解説に うんちく', () => {
    const kanaToPref = new Map(prefectures.map((p) => [`{${p.name}|${p.kana}}`, p]))
    for (let seed = 1; seed <= 300; seed++) {
      const g = generateQuestion({ kind: 'map-shape' }, createRng(seed), 'x')
      const q = g.question as ShapeChoiceQuestion
      expect(q.type).toBe('shape_choice')
      expect(q.choices).toHaveLength(4)
      expect(new Set(q.choices).size).toBe(4)
      const ans = prefById(q.shapeOf)!
      expect(q.answer).toBe(`{${ans.name}|${ans.kana}}`)
      expect(q.explanation).toContain(ans.trivia)
      expect(g.templateId).toBe(`shape:${q.shapeOf}`)
      if (prefsOfRegion(ans.region).length > 1) {
        const same = q.choices.filter((c) => c !== q.answer && kanaToPref.get(c)!.region === ans.region)
        expect(same.length, q.choices.join()).toBeGreaterThanOrEqual(1)
      }
    }
  })
})

describe('ふりがな（第6.5段階）', () => {
  const ok = (s: string | undefined) => s === undefined || (isValidRuby(s) && !hasBareKanji(s))
  const rules: GeneratorRule[] = [
    { kind: 'map-region' },
    { kind: 'map-pref' },
    ...(['fire', 'ladder', 'ambulance', 'police', 'digger', 'crane'] as const).map((vehicle): GeneratorRule => ({ kind: 'map-pref', vehicle })),
    { kind: 'map-shape' },
  ]

  test('地図の 問題は ぜんぶ ふりがな つき、読み上げに 記法が ない', () => {
    for (const rule of rules) {
      for (let seed = 1; seed <= 200; seed++) {
        const q = generateQuestion(rule, createRng(seed), 'x').question
        expect(ok(q.text), q.text).toBe(true)
        expect(ok(q.explanation), q.explanation).toBe(true)
        if (q.type === 'map_tap') expect(ok(q.successText)).toBe(true)
        if (q.type === 'shape_choice') for (const c of q.choices) expect(ok(c), c).toBe(true)
        expect(q.speakText ?? '').not.toMatch(/[{}|]/)
      }
    }
  })

  test('かげ あての 答えは 選択肢の どれかと 同じ 文字列', () => {
    for (let seed = 1; seed <= 200; seed++) {
      const q = generateQuestion({ kind: 'map-shape' }, createRng(seed), 'x').question as ShapeChoiceQuestion
      expect(q.choices).toContain(q.answer)
      expect(q.answer).toBe(`{${prefById(q.shapeOf)!.name}|${prefById(q.shapeOf)!.kana}}`)
    }
  })
})

describe('新幹線で 県へ 行く（第9段階）', () => {
  const KINKI: GeneratorRule = { kind: 'map-pref', regions: ['region-kinki'], vehicle: 'fire', themed: true }
  const SHIKOKU: GeneratorRule = { kind: 'map-pref', regions: ['region-shikoku'], vehicle: 'police', themed: true }

  test('新幹線の 表の 県 ID は 全部 ある、四国・沖縄は 入って いない', () => {
    for (const id of Object.keys(shinkansenStops)) expect(prefById(id), id).toBeDefined()
    for (const id of ['pref-36', 'pref-37', 'pref-38', 'pref-39', 'pref-47']) expect(shinkansenStops[id], id).toBeUndefined()
  })

  test('themed の 都道府県の 駅では 新幹線で 行く 問題が 出る、表に ない 県には 出ない', () => {
    let kinki = 0
    for (let seed = 1; seed <= 300; seed++) {
      const k = generateQuestion(KINKI, createRng(seed), 'x')
      const q = k.question as MapTapQuestion
      if (q.vehicle === '🚄') {
        kinki++
        expect(shinkansenStops[q.target], q.target).toBeDefined()
        expect(q.text).toContain(shinkansenStops[q.target])
        expect(q.successText).toBe('とうちゃく！')
        // うんちくの 文と つながらないよう、新幹線の 文の 前で 文を 切る
        expect(q.explanation, q.explanation).toMatch(new RegExp(`[。！？] ?${shinkansenStops[q.target]}が \\{止\\|と\\}まる`))
        expect(k.theme).toBe('train')
        expect(q.speakText).not.toMatch(EMOJI)
      } else {
        expect(k.theme).toBeUndefined()
      }
      expect((generateQuestion(SHIKOKU, createRng(seed), 'x').question as MapTapQuestion).vehicle).not.toBe('🚄')
      expect((generateQuestion({ ...KINKI, themed: undefined }, createRng(seed), 'x').question as MapTapQuestion).vehicle).not.toBe('🚄')
    }
    expect(kinki).toBeGreaterThan(30)
  })

  test('新幹線の 問題の 苦手の 記録は 県ごとの まま', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const { q, templateId } = tapOf(KINKI, seed)
      expect(templateId).toBe(`map:${q.target}`)
    }
  })
})

import { describe, expect, test } from 'vitest'
import { builtInLines } from '../data/areas/kansai'
import { allLines, allQuestions } from './customLines'
import { createInitialSave } from './save'
import { availableCount, buildQuiz, isCorrect, resolveMixedCandidates, type QuizContext } from './quiz'
import { createRng } from './random'
import { createInitialSaveForTest, line } from './testFixtures'
import type { Question, Station } from './types'

const genStation: Station = {
  stationId: 'l.gen',
  name: 'g',
  nameKana: 'じー',
  topic: 't',
  source: { kind: 'generator', rules: [{ kind: 'add', a: [1, 50], b: [1, 49], sumMax: 99, carry: 'any', input: 'number' }] },
}

const fixed: Record<string, Question> = Object.fromEntries(
  ['q1', 'q2', 'q3', 'q4', 'q5', 'q6'].map((id) => [
    id,
    { id, type: 'choice', text: id, choices: ['a', 'b', 'c', 'd'], answer: 'a' } satisfies Question,
  ]),
)
const listStation: Station = {
  stationId: 'l.list',
  name: 'l',
  nameKana: 'える',
  topic: 't',
  source: { kind: 'list', questionIds: Object.keys(fixed) },
}

function ctx(over: Partial<QuizContext> = {}): QuizContext {
  return { save: createInitialSaveForTest(), rng: createRng(1), questions: fixed, lines: [], totalStars: 0, ...over }
}

describe('buildQuiz', () => {
  test.each([3, 5, 7] as const)('generator の駅は設定の問題数（%i）だけ作り、問題文が重ならない', (n) => {
    const save = createInitialSaveForTest()
    save.settings.questionsPerStation = n
    const items = buildQuiz(genStation, ctx({ save }))
    expect(items).toHaveLength(n)
    expect(new Set(items.map((i) => i.question.text)).size).toBe(n)
    items.forEach((it, i) => expect(it.question.id).toBe(`l.gen#${i}`))
  })

  test('list の駅は出さない問題を除き、足りなければ残りだけ出す', () => {
    const save = createInitialSaveForTest()
    save.hiddenQuestionIds = ['q1', 'q2', 'q3', 'q4']
    const items = buildQuiz(listStation, ctx({ save }))
    expect(items).toHaveLength(2)
    expect(items.map((i) => i.question.id).sort()).toEqual(['q5', 'q6'])
  })

  test('list の駅は重複なしで設定の数だけ', () => {
    const items = buildQuiz(listStation, ctx())
    expect(items).toHaveLength(5)
    expect(new Set(items.map((i) => i.question.id)).size).toBe(5)
  })

  test('statKey は list なら問題ID、generator なら gen:駅ID:templateId', () => {
    const l = buildQuiz(listStation, ctx())
    l.forEach((it) => expect(it.statKey).toBe(it.question.id))
    const g = buildQuiz(genStation, ctx())
    g.forEach((it) => {
      expect(it.statKey).toBe('gen:l.gen:add')
      expect(it.sourceStationId).toBe('l.gen')
    })
  })
})

describe('availableCount', () => {
  test('全部 hidden なら 0、generator は Infinity', () => {
    const save = createInitialSaveForTest()
    save.hiddenQuestionIds = Object.keys(fixed)
    expect(availableCount(listStation, ctx({ save }))).toBe(0)
    expect(availableCount(genStation, ctx())).toBe(Infinity)
  })

  test('問題データにない ID は数えない', () => {
    const st: Station = { ...listStation, source: { kind: 'list', questionIds: ['q1', 'nope'] } }
    expect(availableCount(st, ctx())).toBe(1)
  })
})

describe('mixed', () => {
  // 3 駅の路線 m（1・2 は generator、3 は list）と、その手前を混ぜる駅
  const gen = (id: string): Station => ({ ...genStation, stationId: id })
  const m = line('m', 0)
  m.stations = [gen('m.1'), gen('m.2'), { ...listStation, stationId: 'm.3' }]
  const five = line('f', 5, {}, () => ({ source: genStation.source }))
  const lines = [m, five]
  const mixStation = (source: Station['source']): Station => ({ stationId: 'x.mix', name: 'x', nameKana: 'えっくす', topic: 't', source })

  test('stationIds の駅からだけ出す', () => {
    const st = mixStation({ kind: 'mixed', stationIds: ['m.1', 'm.3'], range: 'all' })
    for (let seed = 1; seed <= 30; seed++) {
      const items = buildQuiz(st, ctx({ rng: createRng(seed), lines }))
      expect(items).toHaveLength(5)
      for (const it of items) expect(['m.1', 'm.3']).toContain(it.sourceStationId)
    }
  })

  test('statKey は出題元の駅のもの', () => {
    const st = mixStation({ kind: 'mixed', stationIds: ['m.1'], range: 'all' })
    for (const it of buildQuiz(st, ctx({ lines }))) expect(it.statKey).toBe('gen:m.1:add')
  })

  test('lineIds は開いている駅だけ', () => {
    const save = createInitialSaveForTest()
    save.stars = { 'm.1': 1 }
    const st = mixStation({ kind: 'mixed', lineIds: ['m'], range: 'all' })
    expect(resolveMixedCandidates(st, ctx({ save, lines })).map((s) => s.stationId)).toEqual(['m.1', 'm.2'])
  })

  test('upper-half は後ろ半分', () => {
    const save = createInitialSaveForTest()
    save.unlockedUpTo = { f: 5 }
    const st = mixStation({ kind: 'mixed', lineIds: ['f'], range: 'upper-half' })
    expect(resolveMixedCandidates(st, ctx({ save, lines })).map((s) => s.stationId)).toEqual(['f.3', 'f.4', 'f.5'])
  })

  test('mixed の駅は候補に入らない', () => {
    const save = createInitialSaveForTest()
    save.unlockedUpTo = { m: 3 }
    const inner = { ...mixStation({ kind: 'mixed', stationIds: ['m.1'], range: 'all' }), stationId: 'm.2' }
    const mm = { ...m, stations: [m.stations[0], inner, m.stations[2]] }
    const st = mixStation({ kind: 'mixed', lineIds: ['m'], range: 'all' })
    const got = resolveMixedCandidates(st, ctx({ save, lines: [mm] })).map((s) => s.stationId)
    expect(got).toEqual(['m.1', 'm.3'])
    const st2 = mixStation({ kind: 'mixed', stationIds: ['m.1', 'm.2'], range: 'all' })
    expect(resolveMixedCandidates(st2, ctx({ lines: [mm] })).map((s) => s.stationId)).toEqual(['m.1'])
  })

  test('mixed も出さない問題を除き、問題が重ならない', () => {
    const save = createInitialSaveForTest()
    save.hiddenQuestionIds = ['q1', 'q2', 'q3', 'q4']
    const st = mixStation({ kind: 'mixed', stationIds: ['m.3'], range: 'all' })
    expect(availableCount(st, ctx({ save, lines }))).toBe(2)
    const items = buildQuiz(st, ctx({ save, lines }))
    expect(items.map((i) => i.question.id).sort()).toEqual(['q5', 'q6'])
  })

  test('availableCount は generator を含めば Infinity', () => {
    const st = mixStation({ kind: 'mixed', stationIds: ['m.1', 'm.3'], range: 'all' })
    expect(availableCount(st, ctx({ lines }))).toBe(Infinity)
  })
})

describe('isCorrect', () => {
  const choice: Question = { id: 'c', type: 'choice', text: '', choices: ['あ', 'い', 'う', 'え'], answer: 'い' }
  const num: Question = { id: 'n', type: 'number_input', text: '', answer: 7 }
  const map: Question = { id: 'm', type: 'map_tap', text: '', mapId: 'japan', target: 'pref-27' }

  test('map_tap は 地方が target なら その地方の県で正解', () => {
    const region: Question = { id: 'r', type: 'map_tap', text: '', mapId: 'japan', target: 'region-kinki' }
    expect(isCorrect(region, 'pref-27')).toBe(true)
    expect(isCorrect(region, 'pref-26')).toBe(true)
    expect(isCorrect(region, 'pref-37')).toBe(false)
    expect(isCorrect(map, 'pref-27')).toBe(true)
    expect(isCorrect(map, 'pref-28')).toBe(false)
  })

  test('choice は一致で正解', () => {
    expect(isCorrect(choice, 'い')).toBe(true)
    expect(isCorrect(choice, 'あ')).toBe(false)
  })
  test('number は数字だけで値が一致すれば正解', () => {
    expect(isCorrect(num, '7')).toBe(true)
    expect(isCorrect(num, '07')).toBe(true)
    expect(isCorrect(num, '')).toBe(false)
    expect(isCorrect(num, '7a')).toBe(false)
    expect(isCorrect(num, '8')).toBe(false)
  })
  test('map_tap は target と一致で正解', () => {
    expect(isCorrect(map, 'pref-27')).toBe(true)
    expect(isCorrect(map, 'pref-26')).toBe(false)
  })
})

describe('同じ回に 同じ答えを出さない', () => {
  test('地図の駅は 同じ県を 2 回出さない（ほのめかし の有無で文がちがっても）', () => {
    const station = builtInLines.flatMap((l) => l.stations).find((s) => s.stationId === 'osaka-monorail.hotarugaike')!
    for (let seed = 1; seed <= 200; seed++) {
      const items = buildQuiz(station, { save: createInitialSave(), rng: createRng(seed), questions: {}, lines: builtInLines, totalStars: 0 })
      const targets = items.map((i) => (i.question.type === 'map_tap' ? i.question.target : ''))
      expect(new Set(targets).size, `seed ${seed}: ${targets.join()}`).toBe(items.length)
    }
  })
})

describe('特別路線', () => {
  test('特別路線の えらぶ もんだいは 答えの順を まぜる', () => {
    const save = {
      ...createInitialSave(),
      customLines: [{ lineId: 'custom-abc', name: 'おうち線', color: '#E4007F', solver: 'child' as const, stationNames: [] }],
      customQuestions: Array.from({ length: 5 }, (_, i) => ({
        id: `custom-q-0000000${i}`, type: 'choice' as const, text: `q${i}`, choices: ['あ', 'い', 'う'], answer: 'あ',
        lineId: 'custom-abc', createdAt: `2026-12-11T00:0${i}:00Z`,
      })),
    }
    const lines = allLines(save)
    const station = lines.find((l) => l.lineId === 'custom-abc')!.stations[0]
    const firsts = new Set<string>()
    for (let seed = 1; seed <= 20; seed++) {
      for (const it of buildQuiz(station, { save, rng: createRng(seed), questions: allQuestions(save), lines, totalStars: 0 })) {
        if (it.question.type !== 'choice') throw new Error('choice のはず')
        expect([...it.question.choices].sort()).toEqual(['あ', 'い', 'う'])
        firsts.add(it.question.choices[0])
      }
    }
    expect(firsts.size).toBeGreaterThan(1)
  })
})

describe('好きな ものの 話（第9段階）', () => {
  test('テーマ付きの 駅では 同じ テーマが 2 問 続かない', () => {
    const osaka = builtInLines.find((l) => l.lineId === 'jr-kyoto')!.stations.find((s) => s.stationId === 'jr-kyoto.osaka')!
    const save = createInitialSave()
    let pairs = 0
    for (let seed = 1; seed <= 300; seed++) {
      const ctx: QuizContext = { save, rng: createRng(seed), questions: {}, lines: builtInLines, totalStars: 0 }
      const items = buildQuiz(osaka, ctx)
      for (let i = 1; i < items.length; i++) {
        const [a, b] = [items[i - 1].theme, items[i].theme]
        if (a && b) {
          pairs++
          expect(b, `seed ${seed}`).not.toBe(a)
        }
      }
    }
    expect(pairs).toBeGreaterThan(20)
  })
})

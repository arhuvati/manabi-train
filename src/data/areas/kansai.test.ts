import { describe, expect, test } from 'vitest'
import { buildQuiz } from '../../domain/quiz'
import { createRng } from '../../domain/random'
import { createInitialSave } from '../../domain/save'
import { fixedQuestions } from '../questions'
import { builtInLines, findStation, kansai } from './kansai'

const names = (lineId: string) => builtInLines.find((l) => l.lineId === lineId)!.stations.map((s) => s.name)

describe('関西エリアのデータ', () => {
  test('エリアと路線', () => {
    expect(kansai.areaId).toBe('kansai')
    expect(kansai.name).toBe('かんさい')
    expect(builtInLines.map((l) => l.lineId)).toEqual(['jr-kyoto', 'hankyu-kyoto', 'osaka-monorail', 'shinkansen'])
  })

  test('路線と駅の数', () => {
    expect(builtInLines.map((l) => l.stations.length)).toEqual([17, 28, 14, 6])
  })

  test('駅名の並び', () => {
    expect(names('jr-kyoto')).toEqual([
      '大阪', '新大阪', '東淀川', '吹田', '岸辺', '千里丘', '茨木', 'JR総持寺', '摂津富田', '高槻',
      '島本', '山崎', '長岡京', '向日町', '桂川', '西大路', '京都',
    ])
    expect(names('hankyu-kyoto')).toEqual([
      '大阪梅田', '十三', '南方', '崇禅寺', '淡路', '上新庄', '相川', '正雀', '摂津市', '南茨木',
      '茨木市', '総持寺', '富田', '高槻市', '上牧', '水無瀬', '大山崎', '西山天王山', '長岡天神', '西向日',
      '東向日', '洛西口', '桂', '西京極', '西院', '大宮', '烏丸', '京都河原町',
    ])
    expect(names('osaka-monorail')).toEqual([
      '大阪空港', '蛍池', '柴原阪大前', '少路', '千里中央', '山田', '万博記念公園', '宇野辺', '南茨木', '沢良宜',
      '摂津', '南摂津', '大日', '門真市',
    ])
    expect(names('shinkansen')).toEqual(['京都', '新大阪', '新神戸', '西明石', '姫路', '相生'])
  })

  test('stationId はすべてちがい、lineId. で始まる', () => {
    const ids = builtInLines.flatMap((l) => l.stations.map((s) => s.stationId))
    expect(new Set(ids).size).toBe(ids.length)
    for (const l of builtInLines) for (const s of l.stations) expect(s.stationId.startsWith(`${l.lineId}.`)).toBe(true)
  })

  test('nameKana はひらがなだけ', () => {
    for (const l of builtInLines) {
      expect(l.nameKana).toMatch(/^[ぁ-んー ]+$/)
      for (const s of l.stations) expect(s.nameKana, s.stationId).toMatch(/^[ぁ-んー]+$/)
    }
  })

  test('topic が空でない', () => {
    for (const l of builtInLines) for (const s of l.stations) expect(s.topic.length, s.stationId).toBeGreaterThan(0)
  })

  test('新幹線のしきい値', () => {
    expect(builtInLines[3].stations.map((s) => s.minTotalStars)).toEqual([10, 25, 40, 60, 80, 100])
  })

  test('findStation', () => {
    const f = findStation(builtInLines, 'jr-kyoto.ibaraki')!
    expect(f.line.lineId).toBe('jr-kyoto')
    expect(f.station.name).toBe('茨木')
    expect(f.index).toBe(6)
    expect(findStation(builtInLines, 'nope')).toBeUndefined()
  })

  test('generator の駅はどの seed でも出題できる', () => {
    const save = createInitialSave()
    const gens = builtInLines.flatMap((l) => l.stations).filter((s) => s.source.kind === 'generator')
    expect(gens.length).toBeGreaterThan(0)
    for (const s of gens) {
      for (let seed = 1; seed <= 200; seed++) {
        const items = buildQuiz(s, { save, rng: createRng(seed), questions: fixedQuestions, lines: builtInLines, totalStars: 0 })
        expect(items).toHaveLength(5)
      }
    }
  })
})

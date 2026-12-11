import { expect, test } from 'vitest'
import { kanjiRows } from './kanji'

// 学年別漢字配当表（2020年度〜）
const GRADE1 = '一右雨円王音下火花貝学気九休玉金空月犬見五口校左三山子四糸字耳七車手十出女小上森人水正生青夕石赤千川先早草足村大男竹中虫町天田土二日入年白八百文木本名目立力林六'
const GRADE2 =
  '引羽雲園遠何科夏家歌画回会海絵外角楽活間丸岩顔汽記帰弓牛魚京強教近兄形計元言原戸古午後語工公広交光考行高黄合谷国黒今才細作算止市矢姉思紙寺自時室社弱首秋週春書少場色食心新親図数西声星晴切雪船線前組走多太体台地池知茶昼長鳥朝直通弟店点電刀冬当東答頭同道読内南肉馬売買麦半番父風分聞米歩母方北毎妹万明鳴毛門夜野友用曜来里理話'

const sorted = (s: Iterable<string>) => [...s].sort().join('')

test('小1は 80 字、小2は 160 字で配当表と一致', () => {
  expect([...GRADE1]).toHaveLength(80)
  expect([...GRADE2]).toHaveLength(160)
  expect(sorted(kanjiRows.filter((r) => r.grade === 1).map((r) => r.char))).toBe(sorted(GRADE1))
  expect(sorted(kanjiRows.filter((r) => r.grade === 2).map((r) => r.char))).toBe(sorted(GRADE2))
})

test('字に重複がない', () => {
  expect(new Set(kanjiRows.map((r) => r.char)).size).toBe(kanjiRows.length)
})

test('各 group 6 字以上、group の学年がそろっている', () => {
  const groups = new Map<string, number[]>()
  for (const r of kanjiRows) groups.set(r.group, [...(groups.get(r.group) ?? []), r.grade])
  expect(groups.size).toBe(12)
  for (const [g, grades] of groups) {
    expect(grades.length, g).toBeGreaterThanOrEqual(6)
    expect(new Set(grades).size, g).toBe(1)
    expect(g.startsWith(`g${grades[0]}-`), g).toBe(true)
  }
})

test('readings はひらがなだけで 1 つ以上・重複なし、example に字が入っている', () => {
  for (const r of kanjiRows) {
    expect(r.readings.length, r.char).toBeGreaterThan(0)
    expect(new Set(r.readings).size, r.char).toBe(r.readings.length)
    for (const y of r.readings) expect(y, r.char).toMatch(/^[ぁ-ゟ]+$/)
    expect(r.example, r.char).toContain(r.char)
  }
})

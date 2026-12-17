import { expect, test } from 'vitest'
import { kanjiWords, katakanaWords } from './words'

test('カタカナの ことばは各 category 8 語以上', () => {
  for (const cat of ['vehicle', 'work', 'dino', 'bug', 'animal', 'sports', 'food', 'rail']) {
    expect(katakanaWords.filter((w) => w.category === cat).length, cat).toBeGreaterThanOrEqual(8)
  }
})

test('カタカナの ことばの kata・hira に重複がない、文字の種類が正しい', () => {
  expect(new Set(katakanaWords.map((w) => w.kata)).size).toBe(katakanaWords.length)
  expect(new Set(katakanaWords.map((w) => w.hira)).size).toBe(katakanaWords.length)
  for (const w of katakanaWords) {
    expect(w.kata).toMatch(/^[゠-ヿ]+$/)
    expect(w.hira).toMatch(/^[ぁ-ゟー]+$/)
  }
})

test('かんじの ことばは各 category 8 語以上・重複なし', () => {
  for (const cat of ['vehicle', 'play', 'nature', 'town']) {
    expect(kanjiWords.filter((w) => w.category === cat).length, cat).toBeGreaterThanOrEqual(8)
  }
  expect(new Set(kanjiWords.map((w) => w.word)).size).toBe(kanjiWords.length)
  expect(new Set(kanjiWords.map((w) => w.reading)).size).toBe(kanjiWords.length)
  for (const w of kanjiWords) {
    expect(w.word).toMatch(/[一-鿿]/)
    expect(w.reading).toMatch(/^[ぁ-ゟ]+$/)
  }
})

test('好きな ものの ことばが 入っている（第9段階）', () => {
  const kata = new Set(katakanaWords.map((w) => w.kata))
  for (const k of ['パンタグラフ', 'ドクターイエロー', 'ホームラン', 'キーパー', 'アロサウルス', 'コオロギ']) expect(kata.has(k), k).toBe(true)
  expect(katakanaWords.find((w) => w.kata === 'パンタグラフ')?.category).toBe('rail')
  const kanji = new Set(kanjiWords.map((w) => w.word))
  for (const k of ['新大阪', '名古屋', '化石', '恐竜', '試合']) expect(kanji.has(k), k).toBe(true)
})

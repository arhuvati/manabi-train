import { describe, expect, test } from 'vitest'
import { hasBareKanji, isValidRuby, parseRuby, ruby, rubyPlain, rubyReading } from './ruby'

const S = '{岩手県|いわてけん}へ {出動|しゅつどう}！'

describe('ふりがなの 記法', () => {
  test('parseRuby', () => {
    expect(parseRuby(S)).toEqual([
      { text: '岩手県', ruby: 'いわてけん' },
      { text: 'へ ' },
      { text: '出動', ruby: 'しゅつどう' },
      { text: '！' },
    ])
    expect(parseRuby('3 + 4 = ?')).toEqual([{ text: '3 + 4 = ?' }])
    expect(parseRuby('{岩手県|いわて')).toEqual([{ text: '{岩手県|いわて' }])
  })

  test('rubyPlain と rubyReading', () => {
    expect(rubyPlain(S)).toBe('岩手県へ 出動！')
    expect(rubyReading(S)).toBe('いわてけんへ しゅつどう！')
  })

  test('ruby は 漢字が あるときだけ 記法にする', () => {
    expect(ruby('岩手県', 'いわてけん')).toBe('{岩手県|いわてけん}')
    expect(ruby('さいたま', 'さいたま')).toBe('さいたま')
  })

  test('hasBareKanji', () => {
    expect(hasBareKanji('{電車|でんしゃ}に のる')).toBe(false)
    expect(hasBareKanji('電車に のる')).toBe(true)
    expect(hasBareKanji('パトカー 3だい')).toBe(false)
  })

  test('isValidRuby', () => {
    expect(isValidRuby(S)).toBe(true)
    expect(isValidRuby('パトカー 3だい')).toBe(true)
    expect(isValidRuby('{東京|とうきょう}ー')).toBe(true)
    for (const bad of ['{電車|}', '{電車|でん車}', '{でんしゃ|でんしゃ}', '{電車|でんしゃ', '{{電|でん}車|しゃ}', '電車|でんしゃ}']) {
      expect(isValidRuby(bad), bad).toBe(false)
    }
  })
})

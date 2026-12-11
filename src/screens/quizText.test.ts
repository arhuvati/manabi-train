import { expect, test } from 'vitest'
import { choiceTextSize, textSizeFor } from './quizText'

test('文字の大きさは 漢字の面の 長さで きめる', () => {
  expect(textSizeFor({ id: 'a', type: 'choice', text: '{東京都|とうきょうと}は どこ？', choices: ['a', 'b'], answer: 'a' })).toBe('text-6xl')
  expect(textSizeFor({ id: 'a', type: 'choice', text: 'あいうえお かきくけこ さしすせそ', choices: ['a', 'b'], answer: 'a' })).toBe('text-4xl')
  expect(textSizeFor({ id: 'a', type: 'map_tap', text: 'x', mapId: 'japan', target: 'pref-01' })).toBe('text-3xl')
  // 「{北海道|ほっかいどう}」は 3 字ぶんの大きさ（記法の長さで 小さくしない）
  expect(choiceTextSize(['{北海道|ほっかいどう}', '{沖縄県|おきなわけん}'])).toBe(choiceTextSize(['あいう', 'かきく']))
})

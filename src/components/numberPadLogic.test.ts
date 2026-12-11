import { expect, test } from 'vitest'
import { appendDigit, canSubmit, deleteDigit } from './numberPadLogic'

test('appendDigit は先頭の0を消し、3けたまで', () => {
  expect(appendDigit('', '0')).toBe('0')
  expect(appendDigit('0', '0')).toBe('0')
  expect(appendDigit('0', '7')).toBe('7')
  expect(appendDigit('12', '3')).toBe('123')
  expect(appendDigit('123', '4')).toBe('123')
})

test('deleteDigit は1文字消す', () => {
  expect(deleteDigit('12')).toBe('1')
  expect(deleteDigit('')).toBe('')
})

test('canSubmit は1けた以上で押せる', () => {
  expect(canSubmit('')).toBe(false)
  expect(canSubmit('0')).toBe(true)
})

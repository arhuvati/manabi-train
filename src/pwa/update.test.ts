import { describe, expect, it } from 'vitest'
import { shouldApplyUpdate } from './update'

describe('shouldApplyUpdate', () => {
  it('shouldApplyUpdate はホームのときだけ true', () => {
    expect(shouldApplyUpdate(true, 'home')).toBe(true)
    expect(shouldApplyUpdate(true, 'quiz')).toBe(false)
    expect(shouldApplyUpdate(true, 'result')).toBe(false)
    expect(shouldApplyUpdate(true, 'parent')).toBe(false)
    expect(shouldApplyUpdate(false, 'home')).toBe(false)
  })

  it('起動画面でも 切りかえてよい（まだ 何も 始めていない）', () => {
    expect(shouldApplyUpdate(true, 'start')).toBe(true)
    expect(shouldApplyUpdate(false, 'start')).toBe(false)
  })
})

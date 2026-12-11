import { describe, expect, test } from 'vitest'
import { createRng, randInt, sample, shuffle } from './random'

describe('random', () => {
  test('同じ seed なら同じ列になる', () => {
    const a = createRng(42)
    const b = createRng(42)
    expect([a(), a(), a()]).toEqual([b(), b(), b()])
  })

  test('値は 0 以上 1 未満', () => {
    const r = createRng(7)
    for (let i = 0; i < 1000; i++) {
      const v = r()
      expect(v).toBeGreaterThanOrEqual(0)
      expect(v).toBeLessThan(1)
    }
  })

  test('randInt は両端を含む', () => {
    const r = createRng(1)
    const seen = new Set<number>()
    for (let i = 0; i < 1000; i++) seen.add(randInt(r, 1, 3))
    expect([...seen].sort()).toEqual([1, 2, 3])
  })

  test('sample は重複なしで n 個', () => {
    const r = createRng(3)
    const src = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]
    const got = sample(r, src, 5)
    expect(got).toHaveLength(5)
    expect(new Set(got).size).toBe(5)
    for (const g of got) expect(src).toContain(g)
  })

  test('sample で n が長さより大きいと全部', () => {
    expect(sample(createRng(5), [1, 2, 3], 5).sort()).toEqual([1, 2, 3])
  })

  test('shuffle は元の配列を変えない', () => {
    const src = [1, 2, 3, 4, 5]
    const out = shuffle(createRng(9), src)
    expect(src).toEqual([1, 2, 3, 4, 5])
    expect([...out].sort()).toEqual([1, 2, 3, 4, 5])
  })
})

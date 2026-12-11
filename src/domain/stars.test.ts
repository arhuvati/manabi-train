import { describe, expect, test } from 'vitest'
import { starsFor, totalStars } from './stars'
import { createInitialSaveForTest, line } from './testFixtures'

describe('starsFor', () => {
  test.each([
    [5, 5, 3], [4, 5, 2], [3, 5, 1], [2, 5, 0],
    [3, 3, 3], [2, 3, 1], [1, 3, 0],
    [7, 7, 3], [6, 7, 2], [5, 7, 1], [4, 7, 0],
    [0, 0, 0],
  ])('%i / %i → ★%i', (correct, total, stars) => {
    expect(starsFor(correct, total)).toBe(stars)
  })
})

describe('totalStars', () => {
  test('おとなが とく路線と消えた駅を数えない', () => {
    const a = line('a', 2, { kind: 'custom', solver: 'child' })
    const b = line('b', 1, { kind: 'custom', solver: 'adult' })
    const save = createInitialSaveForTest()
    save.stars = { 'a.1': 2, 'a.2': 3, 'b.1': 3, 'gone.x': 3 }
    expect(totalStars(save, [a, b])).toBe(5)
  })
})

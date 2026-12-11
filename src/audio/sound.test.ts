import { expect, test } from 'vitest'
import { createPlayer, noteFreq, SOUNDS } from './sound'

test('noteFreq', () => {
  expect(noteFreq('A4')).toBeCloseTo(440, 2)
  expect(noteFreq('C4')).toBeCloseTo(261.63, 2)
  expect(noteFreq('C5')).toBeCloseTo(523.25, 2)
  expect(noteFreq('F#4')).toBeCloseTo(369.99, 2)
})

test('SOUNDS の音は ぜんぶ 読める、不正解の音は 短く 低め', () => {
  for (const notes of Object.values(SOUNDS)) for (const n of notes) expect(Number.isFinite(noteFreq(n.note)), n.note).toBe(true)
  const lowestCorrect = Math.min(...SOUNDS.correct.map((n) => noteFreq(n.note)))
  for (const n of SOUNDS.wrong) expect(noteFreq(n.note)).toBeLessThan(lowestCorrect)
  expect(SOUNDS.wrong.reduce((a, n) => a + n.beats, 0)).toBeLessThanOrEqual(2)
})

test('AudioContext が ない環境では 何もしない', () => {
  const p = createPlayer(undefined)
  expect(() => {
    p.unlock()
    p.play('correct')
    p.playNotes([{ note: 'C4', beats: 1 }])
  }).not.toThrow()
})

test('止まっている 音の しくみ（iPad で 別アプリから 戻ったとき）は 鳴らす前に 再開する', () => {
  let resumed = 0
  const param = { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} }
  const node = { frequency: param, gain: param, type: '', connect: (n: unknown) => n, start() {}, stop() {} }
  const fake = {
    state: 'interrupted',
    currentTime: 0,
    destination: {},
    createOscillator: () => node,
    createGain: () => node,
    resume: () => {
      resumed++
      return Promise.resolve()
    },
  }
  const p = createPlayer(() => fake as unknown as AudioContext)
  p.play('correct')
  expect(resumed).toBe(1)
  fake.state = 'running'
  p.play('correct')
  expect(resumed).toBe(1)
})

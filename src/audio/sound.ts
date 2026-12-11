// 効果音（Web Audio で合成）。音名で鳴らせるので、将来の音楽の教科にも使える
type Note = { note: string; beats: number }

const SEMI: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }

/** 'A4' → 440（平均律）。'C#5'・'Bb3' も読める */
export function noteFreq(note: string): number {
  const m = /^([A-G])(#|b)?(\d)$/.exec(note)
  if (!m) return NaN
  const midi = (Number(m[3]) + 1) * 12 + SEMI[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0)
  return 440 * 2 ** ((midi - 69) / 12)
}

export const SOUNDS = {
  correct: [
    { note: 'C5', beats: 0.5 },
    { note: 'E5', beats: 0.5 },
    { note: 'G5', beats: 1 },
  ],
  // ブザーにしない：低めの やさしい 2 音
  wrong: [
    { note: 'E4', beats: 0.5 },
    { note: 'C4', beats: 1 },
  ],
  clear: [
    { note: 'C5', beats: 0.5 },
    { note: 'E5', beats: 0.5 },
    { note: 'G5', beats: 0.5 },
    { note: 'C6', beats: 1.5 },
  ],
  unlock: [
    { note: 'G5', beats: 0.25 },
    { note: 'C6', beats: 0.25 },
    { note: 'E6', beats: 0.25 },
    { note: 'G6', beats: 1 },
  ],
} satisfies Record<string, Note[]>

export type SoundName = keyof typeof SOUNDS

export function createPlayer(makeContext: (() => AudioContext) | undefined) {
  let ctx: AudioContext | null = null
  const get = () => {
    if (!ctx && makeContext) {
      try {
        ctx = makeContext()
      } catch {
        ctx = null
      }
    }
    return ctx
  }
  const playNotes = (notes: Note[], bpm = 240) => {
    const c = get()
    if (!c) return
    try {
      // iPad では 別アプリから 戻ると 止まった（interrupted）まま になる。鳴らす前に 再開する
      if (c.state !== 'running') {
        try {
          void Promise.resolve(c.resume()).catch(() => {})
        } catch {
          // 再開できなくても 先へ
        }
      }
      const beat = 60 / bpm
      let t = c.currentTime + 0.02
      for (const n of notes) {
        const len = n.beats * beat
        const osc = c.createOscillator()
        const gain = c.createGain()
        osc.type = 'triangle'
        osc.frequency.value = noteFreq(n.note)
        gain.gain.setValueAtTime(0.0001, t)
        gain.gain.exponentialRampToValueAtTime(0.18, t + 0.015)
        gain.gain.exponentialRampToValueAtTime(0.0001, t + len)
        osc.connect(gain).connect(c.destination)
        osc.start(t)
        osc.stop(t + len + 0.02)
        t += len
      }
    } catch {
      // 鳴らなくても遊べる
    }
  }
  return {
    playNotes,
    play: (name: SoundName) => playNotes(SOUNDS[name]),
    /** iPad では 最初のタップの中で resume しないと 音が出ない */
    unlock() {
      try {
        void get()?.resume()
      } catch {
        // 何もしない
      }
    },
  }
}

type WindowWithWebkit = Window & { webkitAudioContext?: typeof AudioContext }
const Ctor =
  typeof window === 'undefined' ? undefined : (window.AudioContext ?? (window as WindowWithWebkit).webkitAudioContext)

export const player = createPlayer(Ctor ? () => new Ctor() : undefined)

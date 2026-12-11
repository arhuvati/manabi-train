// 読み上げ（Web Speech API）。API がない環境では何もしない
import { answerLabel } from '../domain/quiz'
import { rubyReading } from '../domain/ruby'
import type { Question } from '../domain/types'

export type UtteranceLike = { text: string; lang: string; rate: number; volume: number; voice: unknown }
export type SpeechSynthesisLike = {
  cancel(): void
  speak(u: UtteranceLike): void
  getVoices?(): { lang: string; localService: boolean }[]
}
export type SpeechEnv = { synth?: SpeechSynthesisLike; Utterance?: new (text: string) => UtteranceLike }

const EMOJI = /[\p{Extended_Pictographic}️‍]/gu

/** ふりがなの記法は よみにし、絵文字と（かっこ の中＝漢字の そえがき）を消し、空白を まとめる */
export function cleanForSpeech(s: string): string {
  return rubyReading(s)
    .replace(EMOJI, '').replace(/（[^）]*）/g, ' ').replace(/\s+/g, ' ').trim()
}

/** 問題の読み上げ。display（大きく出す字）は 答えにつながるので読まない */
export function questionSpeech(q: Question): string {
  return cleanForSpeech(q.speakText ?? q.text)
}

export function feedbackSpeech(q: Question, correct: boolean): string {
  const head = correct
    ? `せいかい！ ${q.type === 'map_tap' && q.successText ? q.successText : ''}`
    : `ざんねん。こたえは ${answerLabel(q)}。`
  return cleanForSpeech(`${head} ${q.explanation ?? ''}`)
}

export function pickJapaneseVoice<V extends { lang: string; localService: boolean }>(voices: readonly V[]): V | undefined {
  const ja = voices.filter((v) => v.lang.toLowerCase().startsWith('ja'))
  return ja.find((v) => v.localService) ?? ja[0]
}

export function createSpeaker(env: SpeechEnv | (() => SpeechEnv)) {
  const get = () => (typeof env === 'function' ? env() : env)
  return {
    speak(text: string) {
      const { synth, Utterance } = get()
      const t = cleanForSpeech(text)
      if (!synth || !Utterance || !t) return
      try {
        synth.cancel()
        const u = new Utterance(t)
        u.lang = 'ja-JP'
        u.rate = 0.9
        const voice = pickJapaneseVoice(synth.getVoices?.() ?? [])
        if (voice) u.voice = voice
        synth.speak(u)
      } catch {
        // 読めなくても遊べる
      }
    },
    /** iPad では 最初のタップの中で一度 speak しないと 読み上げが鳴らない */
    unlock() {
      const { synth, Utterance } = get()
      if (!synth || !Utterance) return
      try {
        const u = new Utterance(' ')
        u.volume = 0
        synth.speak(u)
      } catch {
        // 何もしない
      }
    },
    stop() {
      try {
        get().synth?.cancel()
      } catch {
        // 何もしない
      }
    },
  }
}

export const speaker = createSpeaker(() =>
  typeof window === 'undefined'
    ? {}
    : {
        synth: window.speechSynthesis as unknown as SpeechSynthesisLike | undefined,
        Utterance: window.SpeechSynthesisUtterance as unknown as SpeechEnv['Utterance'],
      },
)

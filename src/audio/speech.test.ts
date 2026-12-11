import { describe, expect, test } from 'vitest'
import { createRng } from '../domain/random'
import type { Question } from '../domain/types'
import { generateQuestion } from '../generators'
import { cleanForSpeech, createSpeaker, feedbackSpeech, pickJapaneseVoice, questionSpeech } from './speech'

describe('読み上げの文', () => {
  test('questionSpeech は 絵文字と かっこ を読まない、display を読まない', () => {
    expect(questionSpeech({ id: 'a', type: 'choice', text: '🚓 どろぼうだ！', choices: [], answer: '' })).toBe('どろぼうだ！')
    const q: Question = { id: 'b', type: 'choice', text: 'この かんじの よみは？', display: '山', choices: ['やま'], answer: 'やま' }
    expect(questionSpeech(q)).not.toContain('山')
    expect(cleanForSpeech('🏗️ えひめけん（愛媛県）は  しこく')).toBe('えひめけん は しこく')
  })

  test('かんじの よみの 読み上げに こたえが 入らない', () => {
    for (const group of ['g1-kazu', 'g1-shizen']) {
      for (let seed = 1; seed <= 200; seed++) {
        const q = generateQuestion({ kind: 'kanji-reading', group }, createRng(seed), 'x').question
        if (q.type !== 'choice') continue
        expect(questionSpeech(q).split(/[\s「」、。？！]+/), `${group} ${seed}`).not.toContain(q.answer)
      }
    }
  })

  test('feedbackSpeech は 地図の答えを ひらがなで、漢字の かっこ を読まない', () => {
    const q: Question = {
      id: 'm', type: 'map_tap', text: '', mapId: 'japan', target: 'pref-38',
      successText: 'つかまえた！', explanation: 'えひめけん（愛媛県）は しこくちほうに あるよ。',
    }
    const wrong = feedbackSpeech(q, false)
    expect(wrong.startsWith('ざんねん。こたえは えひめけん。')).toBe(true)
    expect(wrong).not.toContain('愛媛県')
    expect(feedbackSpeech(q, true).startsWith('せいかい！ つかまえた！')).toBe(true)
  })
})

describe('createSpeaker', () => {
  class FakeUtterance {
    lang = ''
    rate = 1
    volume = 1
    voice: unknown = null
    text: string
    constructor(text: string) {
      this.text = text
    }
  }
  const fakeSynth = () => {
    const log: string[] = []
    const spoken: FakeUtterance[] = []
    return {
      log,
      spoken,
      synth: {
        cancel: () => log.push('cancel'),
        speak: (u: FakeUtterance) => {
          log.push('speak')
          spoken.push(u)
        },
        getVoices: () => [
          { lang: 'en-US', localService: true, name: 'en' },
          { lang: 'ja-JP', localService: true, name: 'kyoko' },
        ],
      },
    }
  }

  test('speak は 前の読み上げを止めてから読む', () => {
    const f = fakeSynth()
    createSpeaker({ synth: f.synth as never, Utterance: FakeUtterance as never }).speak('🚃 あいう')
    expect(f.log).toEqual(['cancel', 'speak'])
    expect(f.spoken[0]).toMatchObject({ text: 'あいう', lang: 'ja-JP', rate: 0.9 })
    expect((f.spoken[0].voice as { name: string }).name).toBe('kyoko')
  })

  test('空の文は 読まない', () => {
    const f = fakeSynth()
    createSpeaker({ synth: f.synth as never, Utterance: FakeUtterance as never }).speak('🚃')
    expect(f.log).toEqual([])
  })

  test('speechSynthesis が ない環境では 何もしない', () => {
    const s = createSpeaker({})
    expect(() => {
      s.unlock()
      s.speak('あ')
      s.stop()
    }).not.toThrow()
  })

  test('pickJapaneseVoice は 日本語の 端末内の声を えらぶ', () => {
    const v = [
      { lang: 'ja-JP', localService: false, name: 'net' },
      { lang: 'en-US', localService: true, name: 'en' },
      { lang: 'ja-JP', localService: true, name: 'local' },
    ]
    expect(pickJapaneseVoice(v)?.name).toBe('local')
    expect(pickJapaneseVoice([v[1]])).toBeUndefined()
  })
})

describe('ふりがな', () => {
  test('questionSpeech・feedbackSpeech に 記法が 残らない', () => {
    const q = {
      id: 'm', type: 'map_tap' as const, mapId: 'japan' as const, target: 'pref-03',
      text: '🚒 {岩手県|いわてけん}へ {出動|しゅつどう}！', successText: '{消|け}し{止|と}めた！',
      explanation: '{岩手県|いわてけん}は {東北地方|とうほくちほう}に あるよ',
    }
    expect(questionSpeech(q)).toBe('いわてけんへ しゅつどう！')
    expect(feedbackSpeech(q, true)).toBe('せいかい！ けしとめた！ いわてけんは とうほくちほうに あるよ')
    expect(questionSpeech({ ...q, speakText: 'よみあげ' })).toBe('よみあげ')
  })
})

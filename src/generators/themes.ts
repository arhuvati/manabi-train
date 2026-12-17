// 好きな ものの 話（第9段階・docs/specs/2026-12-17-interest-theme-design.md）。
// 計算だけの 駅の 問題を、同じ 数・同じ 答えの まま 1 行の 話に する ための 表。
// 数え方は どの 数でも 読みが 正しい ものだけ（hon・hiki、または 台・個・回）。人は 1・2・4 で 読みが 変わるので 使わない
import type { Rng } from '../domain/random'
import type { Theme } from '../domain/types'
import { hiki, hon } from './storyTemplates'

/** 話に する 割合：3 問に 1 問くらい */
export const THEMED_RATE = 1 / 3

/** テーマの 出やすさ。新幹線・電車は いちばん 人気なので 2 倍 */
export const THEME_WEIGHTS: Record<Theme, number> = { train: 2, work: 1, soccer: 1, baseball: 1, dino: 1, bug: 1 }

export function isTheme(tag: string): tag is Theme {
  return Object.hasOwn(THEME_WEIGHTS, tag)
}

export function pickTheme(rng: Rng): Theme {
  const entries = Object.entries(THEME_WEIGHTS) as [Theme, number][]
  let r = rng() * entries.reduce((sum, [, w]) => sum + w, 0)
  for (const [theme, w] of entries) {
    r -= w
    if (r < 0) return theme
  }
  return entries[entries.length - 1][0]
}

export type ThemeWords = {
  emoji: string
  /** 数え方つきの 数（例：3{本|ぼん}） */
  count(n: number): string
  /** はじめの ようす。null なら「何本か」 */
  have(n: number | null): string
  /** 増える 文。null なら「何本か」 */
  gain(n: number | null): string
  /** 減る 文。null なら「何本か」 */
  lose(n: number | null): string
  /** 「{何本|なんぼん}」 */
  ask: string
  /** 増えた 数を きく 文 */
  askGain: string
  /** 減った 数を きく 文 */
  askLose: string
  /** かずの ならびの 前に つける 文 */
  seqLabel: string
}

const ko = (n: number) => `${n}{個|こ}`
const dai = (n: number) => `${n}{台|だい}`

function words(
  emoji: string,
  count: (n: number) => string,
  some: string,
  have: (c: string) => string,
  gain: (c: string) => string,
  lose: (c: string) => string,
  ask: string,
  askGain: string,
  askLose: string,
  seqLabel: string,
): ThemeWords {
  const c = (n: number | null) => (n === null ? some : count(n))
  return {
    emoji,
    count,
    have: (n) => have(c(n)),
    gain: (n) => gain(c(n)),
    lose: (n) => lose(c(n)),
    ask,
    askGain,
    askLose,
    seqLabel,
  }
}

export const themeWords: Record<Theme, ThemeWords> = {
  train: words(
    '🚄',
    hon,
    '{何本|なんぼん}か',
    (c) => `{駅|えき}に {新幹線|しんかんせん}が ${c} {止|と}まって いるよ。`,
    (c) => `${c} {着|つ}いたよ。`,
    (c) => `${c} {出発|しゅっぱつ} したよ。`,
    '{何本|なんぼん}',
    '{何本|なんぼん} {着|つ}いた？',
    '{何本|なんぼん} {出発|しゅっぱつ} した？',
    '{新幹線|しんかんせん}を かぞえよう',
  ),
  work: words(
    '🚒',
    dai,
    '{何台|なんだい}か',
    (c) => `{消防署|しょうぼうしょ}に {消防車|しょうぼうしゃ}が ${c} いるよ。`,
    (c) => `${c} {帰|かえ}って きたよ。`,
    (c) => `${c} {出動|しゅつどう} したよ。`,
    '{何台|なんだい}',
    '{何台|なんだい} {帰|かえ}って きた？',
    '{何台|なんだい} {出動|しゅつどう} した？',
    '{消防車|しょうぼうしゃ}を かぞえよう',
  ),
  soccer: words(
    '⚽',
    ko,
    '{何個|なんこ}か',
    (c) => `サッカーボールが ${c} あるよ。`,
    (c) => `${c} もらったよ。`,
    (c) => `${c} かたづけたよ。`,
    '{何個|なんこ}',
    '{何個|なんこ} もらった？',
    '{何個|なんこ} かたづけた？',
    'サッカーボールを かぞえよう',
  ),
  baseball: words(
    '⚾',
    hon,
    '{何本|なんぼん}か',
    (c) => `ベンチに バットが ${c} あるよ。`,
    (c) => `${c} {持|も}って きたよ。`,
    (c) => `${c} {持|も}って いったよ。`,
    '{何本|なんぼん}',
    '{何本|なんぼん} {持|も}って きた？',
    '{何本|なんぼん} {持|も}って いった？',
    '{野球|やきゅう}の バットを かぞえよう',
  ),
  dino: words(
    '🦖',
    ko,
    '{何個|なんこ}か',
    (c) => `{恐竜|きょうりゅう}の たまごが ${c} あるよ。`,
    (c) => `${c} {見|み}つけたよ。`,
    (c) => `${c} かえったよ。`,
    '{何個|なんこ}',
    '{何個|なんこ} {見|み}つけた？',
    '{何個|なんこ} かえった？',
    '{恐竜|きょうりゅう}の たまごを かぞえよう',
  ),
  bug: words(
    '🪲',
    hiki,
    '{何匹|なんびき}か',
    (c) => `カブトムシが ${c} いるよ。`,
    (c) => `${c} {来|き}たよ。`,
    (c) => `${c} とんで いったよ。`,
    '{何匹|なんびき}',
    '{何匹|なんびき} {来|き}た？',
    '{何匹|なんびき} とんで いった？',
    'カブトムシを かぞえよう',
  ),
}

/** 足し算・引き算の 話（絵文字は つけない：読み上げに 入れない ため）。答えは a + b、または a - b のまま */
export function addStory(w: ThemeWords, a: number, b: number): string {
  return `${w.have(a)}${w.gain(b)}{全部|ぜんぶ}で ${w.ask}？`
}
export function subStory(w: ThemeWords, a: number, b: number): string {
  return `${w.have(a)}${w.lose(b)}{残|のこ}りは ${w.ask}？`
}

/** □を さがせ の 話（絵文字は つけない）。a op b = c の a か b を きく */
export function missingStory(w: ThemeWords, m: { a: number; b: number; c: number; op: '+' | '-'; blank: 'a' | 'b' }): string {
  if (m.op === '+') {
    return m.blank === 'a'
      ? `${w.have(null)}${w.gain(m.b)}{全部|ぜんぶ}で ${w.count(m.c)}。はじめは ${w.ask}？`
      : `${w.have(m.a)}${w.gain(null)}{全部|ぜんぶ}で ${w.count(m.c)}。${w.askGain}`
  }
  return m.blank === 'a'
    ? `${w.have(null)}${w.lose(m.b)}{残|のこ}りは ${w.count(m.c)}。はじめは ${w.ask}？`
    : `${w.have(m.a)}${w.lose(null)}{残|のこ}りは ${w.count(m.c)}。${w.askLose}`
}

// クイズ画面の字の大きさ。記法 {漢字|よみ} の長さではなく、見える漢字の面の長さで決める
import { rubyPlain } from '../domain/ruby'
import type { Question } from '../domain/types'

export function textSizeFor(q: Question): string {
  if (q.type === 'map_tap' || q.type === 'shape_choice') return 'text-3xl'
  return rubyPlain(q.text).length <= 14 ? 'text-6xl' : 'text-4xl'
}

/** ながい ことば（ティラノサウルス など）は ボタンから はみ出さないよう 小さく、1 文字（かんじ・カタカナ）は 大きく */
export function choiceTextSize(choices: readonly string[]): string {
  const longest = Math.max(...choices.map((c) => rubyPlain(c).length))
  return longest >= 6 ? 'text-3xl' : longest >= 4 ? 'text-4xl' : longest === 1 ? 'text-6xl' : 'text-5xl'
}

// ひらがな ⇔ カタカナ の表。hira は一度決めたら変えない（苦手の集計キー kana:<hira> に使う）
export type KanaRow = { hira: string; kata: string; set: 'basic' | 'extended' }

function rows(set: KanaRow['set'], hira: string[], kata: string[]): KanaRow[] {
  if (hira.length !== kata.length) throw new Error(`kana: length mismatch in ${set}`)
  return hira.map((h, i) => ({ hira: h, kata: kata[i], set }))
}
const chars = (s: string) => [...s]
const pairs = (s: string) => s.split(' ')

export const kanaRows: readonly KanaRow[] = [
  // 清音（46）
  ...rows(
    'basic',
    chars('あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわをん'),
    chars('アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワヲン'),
  ),
  // 濁音・半濁音（25）
  ...rows(
    'extended',
    chars('がぎぐげござじずぜぞだぢづでどばびぶべぼぱぴぷぺぽ'),
    chars('ガギグゲゴザジズゼゾダヂヅデドバビブベボパピプペポ'),
  ),
  // 拗音（33）
  ...rows(
    'extended',
    pairs('きゃ きゅ きょ しゃ しゅ しょ ちゃ ちゅ ちょ にゃ にゅ にょ ひゃ ひゅ ひょ みゃ みゅ みょ りゃ りゅ りょ ぎゃ ぎゅ ぎょ じゃ じゅ じょ びゃ びゅ びょ ぴゃ ぴゅ ぴょ'),
    pairs('キャ キュ キョ シャ シュ ショ チャ チュ チョ ニャ ニュ ニョ ヒャ ヒュ ヒョ ミャ ミュ ミョ リャ リュ リョ ギャ ギュ ギョ ジャ ジュ ジョ ビャ ビュ ビョ ピャ ピュ ピョ'),
  ),
  // ちいさい「っ」・のばす音の ことば（12）
  ...rows(
    'extended',
    pairs('こっぷ らっぱ ばった べっど けーき すーぷ ぼーる のーと ろけっと じゅーす すりっぱ すけーと'),
    pairs('コップ ラッパ バッタ ベッド ケーキ スープ ボール ノート ロケット ジュース スリッパ スケート'),
  ),
]

/** まちがえやすい カタカナ（誤答に優先して入れる） */
export const confusableKata: Readonly<Record<string, readonly string[]>> = (() => {
  const groups = ['シツ', 'ソン', 'ウワ', 'クケ', 'ヌス', 'ノメ', 'アマ', 'コユ']
  const out: Record<string, string[]> = {}
  for (const g of groups) for (const c of g) out[c] = [...g].filter((x) => x !== c)
  return out
})()

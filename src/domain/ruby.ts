// ふりがなの記法 {漢字|よみ}（docs/specs/2026-12-11-furigana-design.md）
// 画面は漢字の上に よみ、読み上げは よみ、文字数は 漢字の面 で数える。正誤の比較は 記法の入った文字列のまま

export type RubySeg = { text: string; ruby?: string }

const TOKEN = /\{([^{}|]+)\|([^{}|]+)\}/g
const KANJI = /[\p{Script=Han}々〆ヶ]/u
const READING = /^[ぁ-ゖー]+$/u

export function parseRuby(s: string): RubySeg[] {
  const out: RubySeg[] = []
  let last = 0
  for (const m of s.matchAll(TOKEN)) {
    if (m.index > last) out.push({ text: s.slice(last, m.index) })
    out.push({ text: m[1], ruby: m[2] })
    last = m.index + m[0].length
  }
  if (last < s.length || out.length === 0) out.push({ text: s.slice(last) })
  return out
}

/** 漢字の面だけ */
export function rubyPlain(s: string): string {
  return s.replace(TOKEN, (_, base: string) => base)
}

/** 読みだけ */
export function rubyReading(s: string): string {
  return s.replace(TOKEN, (_, _base: string, reading: string) => reading)
}

/** 名前＋よみ から記法を作る（漢字がなければ そのまま） */
export function ruby(base: string, reading: string): string {
  return KANJI.test(base) ? `{${base}|${reading}}` : base
}

/** 記法の外に 漢字があるか */
export function hasBareKanji(s: string): boolean {
  return KANJI.test(s.replace(TOKEN, ''))
}

/** どの記法も「土台に漢字・よみは ひらがなと ー だけ」で、かっこの書きまちがいが ない */
export function isValidRuby(s: string): boolean {
  let ok = true
  const rest = s.replace(TOKEN, (_, base: string, reading: string) => {
    if (!KANJI.test(base) || !READING.test(reading)) ok = false
    return ''
  })
  return ok && !/[{}|]/.test(rest)
}

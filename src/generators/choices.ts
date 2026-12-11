import { randInt, shuffle, type Rng } from '../domain/random'

/** 数の4択：よくある間違い（±1, ±2, ±10）から誤答を作り、足りなければ近くの数で補う */
export function makeNumberChoices(answer: number, rng: Rng): string[] {
  const wrong = new Set<number>()
  for (const d of shuffle(rng, [1, -1, 2, -2, 10, -10])) {
    const v = answer + d
    if (v >= 0 && v !== answer) wrong.add(v)
    if (wrong.size === 3) break
  }
  const lo = Math.max(0, answer - 10)
  const hi = answer + 10
  while (wrong.size < 3) {
    const v = randInt(rng, lo, hi)
    if (v !== answer) wrong.add(v)
  }
  return shuffle(rng, [answer, ...wrong].map(String))
}

/** 文字の4択の誤答を 3 つ選ぶ。pool から答えと重複を除き、prefer（pool にあるもの）を先に使う */
export function pickDistractors(answer: string, pool: readonly string[], rng: Rng, prefer: readonly string[] = []): string[] {
  const inPool = new Set(pool)
  const out: string[] = []
  const take = (list: readonly string[]) => {
    for (const c of shuffle(rng, [...new Set(list)])) {
      if (out.length === 3) return
      if (c !== answer && inPool.has(c) && !out.includes(c)) out.push(c)
    }
  }
  take(prefer)
  take(pool)
  if (out.length < 3) throw new Error('choices: not enough distractors')
  return out
}

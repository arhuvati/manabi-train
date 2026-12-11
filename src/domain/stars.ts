import type { Line, SaveData, Stars } from './types'

/** 全問正解=★3、8割以上=★2、6割以上=★1、それ未満=★0（小数の誤差を避けて整数で比べる） */
export function starsFor(correct: number, total: number): Stars {
  if (total === 0) return 0
  if (correct === total) return 3
  if (correct * 10 >= total * 8) return 2
  if (correct * 10 >= total * 6) return 1
  return 0
}

/** 路線の駅の最高★の合計。おとなが とく路線と、路線にない駅は数えない */
export function totalStars(save: SaveData, lines: readonly Line[]): number {
  let sum = 0
  for (const l of lines) {
    if (l.solver === 'adult') continue
    for (const s of l.stations) sum += save.stars[s.stationId] ?? 0
  }
  return sum
}

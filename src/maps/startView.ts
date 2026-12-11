// 地図の問題を どの範囲から 始めるか。押す県が小さすぎて 小さい子の指で押せないときは 拡大して始める
import { prefById, regionBBox } from '../data/prefectures'
import { japanMap } from './japanMap'
import { fitBox, pxPerUnit, type Box, type Screen } from './viewport'

const MIN_PX = 24

/** パス（M…L…Z の くりかえし）の面積を、同じ面積の正方形の一辺にする */
export function pathSide(d: string): number {
  let area = 0
  for (const ring of d.split('Z')) {
    const nums = ring.replace(/[ML]/g, ' ').trim().split(/\s+/).filter(Boolean).map(Number)
    if (nums.length < 6) continue
    let a = 0
    for (let i = 0; i < nums.length; i += 2) {
      const j = (i + 2) % nums.length
      a += nums[i] * nums[j + 1] - nums[j] * nums[i + 1]
    }
    area += Math.abs(a) / 2
  }
  return Math.sqrt(area)
}

const sides = new Map(japanMap.prefs.map((p) => [p.id, pathSide(p.d)]))
/** 県の大きさ（細長い 沖縄・長崎も 見た目に近い）。地図の単位 */
export const prefSide = (id: string) => sides.get(id) ?? 0

export function mapStartBox(q: { target: string; zoomTo?: string }, screen: Screen): Box {
  if (q.zoomTo) return fitBox(regionBBox(q.zoomTo), screen)
  const whole = fitBox(japanMap.viewBox as Box, screen)
  const pref = prefById(q.target)
  const bbox = japanMap.prefs.find((p) => p.id === q.target)?.bbox
  if (!pref || !bbox) return whole
  const [x, y, w, h] = bbox
  const size = prefSide(q.target)
  const side = Math.max(w, h) * 6
  const near: Box = [x + w / 2 - side / 2, y + h / 2 - side / 2, side, side]
  // 日本全体 → その県の地方 → 県のまわり の順に、県が MIN_PX 以上で見える いちばん広い範囲
  for (const v of [whole, fitBox(regionBBox(pref.region), screen), fitBox(near, screen)]) {
    if (size * pxPerUnit(v, screen) >= MIN_PX) return v
  }
  return fitBox(bbox, screen)
}

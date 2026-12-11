// 地図の拡大・移動・タップ判定の計算（画面を知らない純粋関数）
export type Box = [x: number, y: number, w: number, h: number]
export type Screen = { width: number; height: number }

const TAP_PX = 10

/** target が 余白つきで画面に収まる viewBox（画面の縦横比に合わせ、真ん中をそろえる） */
export function fitBox(target: Box, screen: Screen, padding = 0.08): Box {
  const [x, y, w, h] = target
  let vw = w * (1 + padding * 2)
  let vh = h * (1 + padding * 2)
  const aspect = screen.width / screen.height
  if (vw / vh > aspect) vh = vw / aspect
  else vw = vh * aspect
  return [x + w / 2 - vw / 2, y + h / 2 - vh / 2, vw, vh]
}

/** at（viewBox の座標）を動かさずに factor 倍に拡大する。幅は limits の中 */
export function zoomAt(view: Box, factor: number, at: [number, number], limits: { min: number; max: number }): Box {
  const [x, y, w, h] = view
  const nw = Math.min(limits.max, Math.max(limits.min, w / factor))
  const s = nw / w
  return [at[0] - (at[0] - x) * s, at[1] - (at[1] - y) * s, nw, h * s]
}

/** 指が dx, dy（px）動いたぶん、地図を同じ向きに動かす */
export function panBy(view: Box, dxPx: number, dyPx: number, screen: Screen): Box {
  const [x, y, w, h] = view
  const u = w / screen.width
  return [x - dxPx * u, y - dyPx * u, w, h]
}

/** 画面の真ん中が 地図（world）の外へ出ないようにする */
export function clampTo(view: Box, world: Box): Box {
  const [x, y, w, h] = view
  const cx = Math.min(world[0] + world[2], Math.max(world[0], x + w / 2))
  const cy = Math.min(world[1] + world[3], Math.max(world[1], y + h / 2))
  return [cx - w / 2, cy - h / 2, w, h]
}

/** 指の動きが小さければタップ（大きければドラッグ） */
export function isTap(start: [number, number], end: [number, number]): boolean {
  return Math.hypot(end[0] - start[0], end[1] - start[1]) < TAP_PX
}

export function pxPerUnit(view: Box, screen: Screen): number {
  return screen.width / view[2]
}

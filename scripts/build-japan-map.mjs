// 日本地図（都道府県）のデータを作る。`npm run build:map` で src/maps/japanMap.ts を書き出す。
// 元データ：jpn-atlas（国土地理院 地球地図日本 2016、BSD-3-Clause）。座標は投影済み（850×680 くらい、y は下向き）。
import fs from 'node:fs'
import { feature } from 'topojson-client'
import { planarTriangleArea, presimplify, simplify } from 'topojson-simplify'

const SIMPLIFY = 0.05 // これより小さい三角形の点は省く（px²）
const MIN_AREA = 1.5 // これより小さい島は省く（各県で一番大きい島は残す）
const PAD = 8

const topo = JSON.parse(fs.readFileSync('node_modules/jpn-atlas/japan/japan.json', 'utf8'))
const prefs = feature(simplify(presimplify(topo, planarTriangleArea), SIMPLIFY), topo.objects.prefectures).features

const area = (ring) => {
  let a = 0
  for (let i = 0; i < ring.length - 1; i++) a += ring[i][0] * ring[i + 1][1] - ring[i + 1][0] * ring[i][1]
  return Math.abs(a / 2)
}
const bboxOf = (rings) => {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity]
  for (const r of rings)
    for (const [x, y] of r) {
      x0 = Math.min(x0, x)
      y0 = Math.min(y0, y)
      x1 = Math.max(x1, x)
      y1 = Math.max(y1, y)
    }
  return [x0, y0, x1, y1]
}

/** 遠い島を省く（子どもの地図で ふつう 載せないところ） */
function keep(code, poly) {
  const [x0, y0, , y1] = bboxOf([poly[0]])
  if (code === '13') return y1 < 345 // 東京：伊豆大島まで（八丈島・小笠原は省く）
  if (code === '46') return y0 < 470 // 鹿児島：屋久島・種子島まで（奄美は省く）
  if (code === '47') return x0 > 115 && x0 < 170 && y0 > 545 // 沖縄：沖縄本島のまわりだけ
  return true
}

// 沖縄本島を 九州の左下の枠へ移す（小さくて押しにくいので 1.6 倍にする。枠の中なので形の大きさは比べない）
const INSET_AT = [98, 418] // 沖縄の左上をここへ
const INSET_SCALE = 1.6
const INSET_PAD = 5

const out = []
for (const f of prefs) {
  const code = f.id
  const polys = (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates)
    .filter((p) => keep(code, p))
    .sort((a, b) => area(b[0]) - area(a[0]))
    .filter((p, i) => i === 0 || area(p[0]) >= MIN_AREA)
  let rings = polys.map((p) => p[0]) // 穴（湖）は描かない
  if (code === '47') {
    const [x0, y0] = bboxOf(rings)
    rings = rings.map((r) => r.map(([x, y]) => [INSET_AT[0] + (x - x0) * INSET_SCALE, INSET_AT[1] + (y - y0) * INSET_SCALE]))
  }
  out.push({ code, rings })
}

const r1 = (v) => Math.round(v * 10) / 10
const pathOf = (rings) =>
  rings
    .map((r) => {
      const pts = r.slice(0, -1).map(([x, y]) => `${r1(x)} ${r1(y)}`)
      return `M${pts[0]}L${pts.slice(1).join(' ')}Z`
    })
    .join('')

const okinawa = out.find((p) => p.code === '47')
const [ox0, oy0, ox1, oy1] = bboxOf(okinawa.rings)
const inset = { x: r1(ox0 - INSET_PAD), y: r1(oy0 - INSET_PAD), w: r1(ox1 - ox0 + INSET_PAD * 2), h: r1(oy1 - oy0 + INSET_PAD * 2) }

const all = bboxOf(out.flatMap((p) => p.rings))
const viewBox = [r1(all[0] - PAD), r1(all[1] - PAD), r1(all[2] - all[0] + PAD * 2), r1(all[3] - all[1] + PAD * 2)]

const prefsOut = out
  .sort((a, b) => a.code.localeCompare(b.code))
  .map(({ code, rings }) => {
    const [x0, y0, x1, y1] = bboxOf(rings)
    return { id: `pref-${code}`, d: pathOf(rings), bbox: [r1(x0), r1(y0), r1(x1 - x0), r1(y1 - y0)] }
  })

const src = `// このファイルは scripts/build-japan-map.mjs が作る。手で直さない（npm run build:map）
// 出典：国土地理院 地球地図日本（2016）を jpn-atlas（BSD-3-Clause）経由で加工。沖縄本島は 1.6 倍にして九州の左下の枠に移し、遠い島は省いた
export type MapPref = { id: string; d: string; bbox: [number, number, number, number] }

export const japanMap: {
  viewBox: [number, number, number, number]
  inset: { x: number; y: number; w: number; h: number }
  prefs: MapPref[]
} = ${JSON.stringify({ viewBox, inset, prefs: prefsOut })}
`
fs.writeFileSync('src/maps/japanMap.ts', src)
console.log(`wrote src/maps/japanMap.ts (${Math.round(src.length / 1024)} KB), viewBox ${viewBox.join(' ')}`)

import { useLayoutEffect, useRef, useState, type PointerEvent, type WheelEvent } from 'react'
import { prefectures } from '../data/prefectures'
import { japanMap } from '../maps/japanMap'
import { clampTo, isTap, panBy, zoomAt, type Box, type Screen } from '../maps/viewport'

export type Mark = 'correct' | 'wrong' | 'hint'

const WORLD = japanMap.viewBox as Box
const LIMITS = { min: WORLD[2] / 14, max: WORLD[2] * 1.2 }
const regionOfPref = new Map(prefectures.map((p) => [p.prefId, p.region]))

// 地方ごとの やさしい色（どこまでが同じ地方か 見て分かるように）
const REGION_FILL: Record<string, string> = {
  'region-hokkaido': '#cfe8ff',
  'region-tohoku': '#d9f2d0',
  'region-kanto': '#ffe3c2',
  'region-chubu': '#e8dcff',
  'region-kinki': '#ffd6de',
  'region-chugoku': '#fff3b8',
  'region-shikoku': '#c9f1ea',
  'region-kyushu': '#ffd9c7',
}
const MARK_FILL: Record<Mark, string> = { correct: '#4ade80', wrong: '#f87171', hint: '#facc15' }

type Gesture = {
  pointers: Map<number, [number, number]>
  start: [number, number] | null
  pinched: boolean
}

/** 日本地図。1 本指ドラッグで移動、2 本指で拡大、タップで県を選ぶ */
export function MapView(props: {
  /** 画面の大きさから 始めの範囲を決める（押す県が小さいときは 拡大して始める） */
  start: (screen: Screen) => Box
  marks: Readonly<Record<string, Mark>>
  disabled: boolean
  onTap: (prefId: string) => void
  vehicleAt?: { prefId: string; emoji: string }
  target?: string
}) {
  const { start, marks, disabled, onTap, vehicleAt, target } = props
  const ref = useRef<HTMLDivElement>(null)
  const [screen, setScreen] = useState<Screen | null>(null)
  // moved：子どもが動かした後の範囲。まだ動かしていなければ 始めの範囲（start）で表示する
  const [moved, setMoved] = useState<Box | null>(null)
  const base = screen && screen.width > 0 && screen.height > 0 ? start(screen) : null
  const view = moved ?? base
  const setView = (f: (v: Box | null) => Box | null) => setMoved((m) => f(m ?? base))
  const gesture = useRef<Gesture>({ pointers: new Map(), start: null, pinched: false })

  useLayoutEffect(() => {
    const el = ref.current!
    const measure = () => setScreen({ width: el.clientWidth, height: el.clientHeight })
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])


  const toMap = (clientX: number, clientY: number, v: Box): [number, number] => {
    const r = ref.current!.getBoundingClientRect()
    return [v[0] + ((clientX - r.left) / r.width) * v[2], v[1] + ((clientY - r.top) / r.height) * v[3]]
  }

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId)
    const g = gesture.current
    g.pointers.set(e.pointerId, [e.clientX, e.clientY])
    if (g.pointers.size === 1) {
      g.start = [e.clientX, e.clientY]
      g.pinched = false
    } else g.pinched = true
  }

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    const g = gesture.current
    const prev = g.pointers.get(e.pointerId)
    if (!prev || !screen) return
    const next: [number, number] = [e.clientX, e.clientY]
    if (g.pointers.size === 1) {
      setView((v) => v && clampTo(panBy(v, next[0] - prev[0], next[1] - prev[1], screen), WORLD))
    } else if (g.pointers.size === 2) {
      const other = [...g.pointers.entries()].find(([id]) => id !== e.pointerId)![1]
      const before = Math.hypot(prev[0] - other[0], prev[1] - other[1])
      const after = Math.hypot(next[0] - other[0], next[1] - other[1])
      const mid: [number, number] = [(next[0] + other[0]) / 2, (next[1] + other[1]) / 2]
      if (before > 0) setView((v) => v && clampTo(zoomAt(v, after / before, toMap(mid[0], mid[1], v), LIMITS), WORLD))
    }
    g.pointers.set(e.pointerId, next)
  }

  const onPointerUp = (e: PointerEvent<HTMLDivElement>) => {
    const g = gesture.current
    g.pointers.delete(e.pointerId)
    if (g.pointers.size > 0 || !g.start) return
    const tapped = !g.pinched && isTap(g.start, [e.clientX, e.clientY])
    g.start = null
    if (!tapped || disabled) return
    const hit = document.elementFromPoint(e.clientX, e.clientY)?.closest('[data-pref]')
    const id = hit?.getAttribute('data-pref')
    if (id) onTap(id)
  }

  const onWheel = (e: WheelEvent<HTMLDivElement>) => {
    setView((v) => v && clampTo(zoomAt(v, e.deltaY < 0 ? 1.2 : 1 / 1.2, toMap(e.clientX, e.clientY, v), LIMITS), WORLD))
  }

  const reset = () => setMoved(null)
  const vehicleBox = vehicleAt && japanMap.prefs.find((p) => p.id === vehicleAt.prefId)?.bbox
  const inset = japanMap.inset

  return (
    <div
      ref={ref}
      data-testid="japan-map"
      data-target={target}
      className="relative min-h-0 flex-1 overflow-hidden rounded-3xl bg-sky-100 shadow-inner"
      style={{ touchAction: 'none' }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onWheel={onWheel}
    >
      {view && (
        <svg viewBox={view.join(' ')} className="h-full w-full select-none">
          <rect x={inset.x} y={inset.y} width={inset.w} height={inset.h} fill="none" stroke="#64748b" strokeWidth={1} vectorEffect="non-scaling-stroke" />
          {japanMap.prefs.map((p) => {
            const mark = marks[p.id]
            return (
              <path
                key={p.id}
                d={p.d}
                data-pref={p.id}
                data-region={regionOfPref.get(p.id)}
                fill={mark ? MARK_FILL[mark] : REGION_FILL[regionOfPref.get(p.id)!]}
                className={mark === 'hint' ? 'animate-pulse' : undefined}
                stroke="#ffffff"
                strokeWidth={1.2}
                vectorEffect="non-scaling-stroke"
              />
            )
          })}
          {vehicleBox && (
            <text
              x={vehicleBox[0] + vehicleBox[2] / 2}
              y={vehicleBox[1] + vehicleBox[3] / 2}
              fontSize={view[2] * 0.07}
              textAnchor="middle"
              dominantBaseline="central"
              className="vehicle-pop"
            >
              {vehicleAt!.emoji}
            </text>
          )}
        </svg>
      )}
      <button
        type="button"
        data-testid="map-reset"
        className="absolute top-3 right-3 min-h-16 rounded-full bg-white/90 px-5 text-xl font-bold shadow active:scale-95"
        onPointerDown={(e) => e.stopPropagation()}
        onPointerUp={(e) => e.stopPropagation()}
        onClick={reset}
      >
        🗾 もとに もどす
      </button>
    </div>
  )
}

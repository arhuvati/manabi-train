import { builtInLines, findStation } from '../data/areas/kansai'
import { kansaiRouteMap, type RouteLabel } from '../data/areas/kansaiMap'
import type { Line } from '../domain/types'
import { VehicleArt } from './VehicleArt'

const [VX, VY, VW, VH] = kansaiRouteMap.viewBox
const toPath = (pts: [number, number][]) => pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x} ${y}`).join(' ')

/** 駅名の置き場所（点からの ずらし と 文字の そろえ方） */
const placement = (side: RouteLabel['side']) => {
  switch (side) {
    case 'below':
      return { dx: 0, dy: 34, anchor: 'middle' as const }
    case 'left':
      return { dx: -16, dy: 8, anchor: 'end' as const }
    case 'right':
      return { dx: 16, dy: 8, anchor: 'start' as const }
    case 'above-left':
      return { dx: 4, dy: -26, anchor: 'end' as const }
    default:
      return { dx: 0, dy: -30, anchor: 'middle' as const }
  }
}

/** ホームの 関西路線図。路線名の ボタンを押すと その路線へ。選んだ電車が JR京都線を 行ったり来たり */
export function RouteMap(props: { runnerId: string; locked: ReadonlySet<string>; onOpen: (lineId: string) => void }) {
  const { runnerId, locked, onOpen } = props
  const lineOf = (id: string) => builtInLines.find((l) => l.lineId === id) as Line
  const drawn = new Set<string>()
  const jrPath = toPath(kansaiRouteMap.routes.find((r) => r.lineId === 'jr-kyoto')!.points)

  return (
    <div className="relative w-full" style={{ aspectRatio: `${VW} / ${VH}` }}>
      <svg viewBox={`${VX} ${VY} ${VW} ${VH}`} className="absolute inset-0 h-full w-full" aria-hidden>
        <rect x={VX} y={VY} width={VW} height={VH} rx={32} fill="#e0f2fe" />
        {kansaiRouteMap.routes.map((r) => (
          <path
            key={r.lineId}
            d={toPath(r.points)}
            fill="none"
            stroke={lineOf(r.lineId).color}
            strokeWidth={r.lineId === 'osaka-monorail' ? 10 : 14}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={locked.has(r.lineId) ? '4 22' : undefined}
          />
        ))}
        {kansaiRouteMap.routes.flatMap((r) =>
          r.labels.map((l) => {
            const key = l.at.join(',')
            const first = !drawn.has(key)
            drawn.add(key)
            const st = findStation(builtInLines, l.stationId)?.station
            const p = placement(l.side)
            return (
              <g key={l.stationId}>
                <circle cx={l.at[0]} cy={l.at[1]} r={9} fill="#fff" stroke={lineOf(r.lineId).color} strokeWidth={5} />
                {first && st && (
                  <text x={l.at[0] + p.dx} y={l.at[1] + p.dy} textAnchor={p.anchor} className="fill-slate-800">
                    <tspan fontSize={24} fontWeight="bold">
                      {st.name}
                    </tspan>
                  </text>
                )}
              </g>
            )
          }),
        )}
        <g data-testid="home-runner" data-runner={runnerId}>
          <animateMotion dur="24s" repeatCount="indefinite" path={jrPath} keyPoints="0;1;0" keyTimes="0;0.5;1" calcMode="linear" />
          <g transform="translate(-40 -46)">
            <VehicleArt id={runnerId} size={80} />
          </g>
        </g>
      </svg>
      {kansaiRouteMap.routes.map((r) => {
        const line = lineOf(r.lineId)
        return (
          <button
            key={r.lineId}
            type="button"
            data-testid={`line-${r.lineId}`}
            className="absolute flex min-h-16 -translate-x-1/2 -translate-y-1/2 flex-col items-center justify-center rounded-2xl border-[6px] bg-white px-5 py-1 shadow-lg active:scale-95"
            style={{ left: `${((r.buttonAt[0] - VX) / VW) * 100}%`, top: `${((r.buttonAt[1] - VY) / VH) * 100}%`, borderColor: line.color }}
            onClick={() => onOpen(r.lineId)}
          >
            <span className="text-xs text-slate-500">{line.nameKana}</span>
            <span className="text-2xl font-bold whitespace-nowrap">
              {locked.has(r.lineId) ? '🔒 ' : ''}
              {line.name}
            </span>
          </button>
        )
      })}
    </div>
  )
}

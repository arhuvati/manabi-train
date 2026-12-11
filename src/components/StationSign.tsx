import type { Line } from '../domain/types'

/** 駅名標ふうのカード：前後の駅名、この駅の名前（漢字＋ふりがな）と内容 */
export function StationSign(props: { line: Line; index: number }) {
  const { line, index } = props
  const station = line.stations[index]
  const prev = line.stations[index - 1]
  const next = line.stations[index + 1]
  return (
    <div className="overflow-hidden rounded-2xl border-4 border-slate-700 bg-white">
      <div className="px-6 pt-4 text-center">
        {station.nameKana !== station.name && <div className="text-xl text-slate-500">{station.nameKana}</div>}
        <div className="text-5xl font-bold tracking-widest">{station.name}</div>
      </div>
      <div className="mt-3 flex items-stretch text-white" style={{ backgroundColor: line.color }}>
        <div className="flex-1 px-4 py-2 text-left text-lg">{prev ? `◀ ${prev.name}` : ''}</div>
        <div className="flex-1 px-4 py-2 text-right text-lg">{next ? `${next.name} ▶` : ''}</div>
      </div>
      <div className="px-6 py-4 text-center text-2xl">{station.topic}</div>
    </div>
  )
}

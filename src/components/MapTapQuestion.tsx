import { isMapTapCorrect, prefsOfRegion } from '../data/prefectures'
import type { MapTapQuestion as Q } from '../domain/types'
import { mapStartBox } from '../maps/startView'
import { MapView, type Mark } from './MapView'

/** 地図タップ問題。正解：県（地方ならその地方の全県）が緑になり、車がその県へ。不正解：押した県が赤、正解が点滅 */
export function MapTapQuestion(props: { q: Q; given: string | null; onAnswer: (prefId: string) => void }) {
  const { q, given, onAnswer } = props
  const targets = q.target.startsWith('region-') ? prefsOfRegion(q.target).map((p) => p.prefId) : [q.target]

  const marks: Record<string, Mark> = {}
  let vehicleAt: { prefId: string; emoji: string } | undefined
  if (given !== null) {
    if (isMapTapCorrect(q.target, given)) {
      for (const t of targets) marks[t] = 'correct'
      if (q.vehicle) vehicleAt = { prefId: given, emoji: q.vehicle }
    } else {
      for (const t of targets) marks[t] = 'hint'
      if (given) marks[given] = 'wrong'
    }
  }

  return (
    <MapView start={(screen) => mapStartBox(q, screen)} marks={marks} disabled={given !== null} onTap={onAnswer} vehicleAt={vehicleAt} target={q.target} />
  )
}

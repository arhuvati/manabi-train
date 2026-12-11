import { allLines } from '../../domain/customLines'
import { statusRows } from '../../domain/parent'
import { useApp } from '../../state/AppState'
import { cell, head, percent, starText } from './format'

/** 学習状況：路線ごとに 駅の ★・遊んだ回数・正答率 */
export function StatusTab() {
  const { state } = useApp()
  const rows = statusRows(state.save, allLines(state.save))
  return (
    <div className="flex flex-col gap-6">
      <h2 className="text-2xl font-bold">学習状況</h2>
      <p className="text-slate-600">回数と正答率は 本番だけを 数えます（練習は 入りません）。</p>
      {rows.map((l) => (
        <div key={l.lineId} className="rounded-xl bg-white shadow">
          <h3 className="px-4 pt-3 text-xl font-bold">{l.name}</h3>
          {l.stations.length === 0 ? (
            <p className="px-4 py-3 text-slate-500">まだ 駅が ありません</p>
          ) : (
            <table className="w-full">
              <thead>
                <tr>
                  <th className={head}>駅</th>
                  <th className={head}>★</th>
                  <th className={head}>回数</th>
                  <th className={head}>正答率</th>
                </tr>
              </thead>
              <tbody>
                {l.stations.map((s) => (
                  <tr key={s.stationId} data-testid={`status-${s.stationId}`} className={s.unlocked ? '' : 'text-slate-400'}>
                    <td className={cell}>
                      {s.name}
                      {!s.unlocked && ' 🔒'}
                    </td>
                    <td className={`${cell} text-amber-500`}>{starText(s.stars)}</td>
                    <td className={cell}>{s.plays}回</td>
                    <td className={cell}>{percent(s.rate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      ))}
    </div>
  )
}

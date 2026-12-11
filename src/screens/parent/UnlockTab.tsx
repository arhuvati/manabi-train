import { builtInLines } from '../../data/areas/kansai'
import { useApp } from '../../state/AppState'
import { selectClass } from './format'

/** 駅の開放：路線ごとに 何駅目まで 開けるか（★の 条件より 先に 開く） */
export function UnlockTab() {
  const { state, dispatch } = useApp()
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-2xl font-bold">駅の開放</h2>
      <p className="text-slate-600">選んだ駅まで、★が なくても 遊べるように なります。「開けない」に すると いつもの 決まり（前の駅で ★1 つ）に もどります。</p>
      {builtInLines.map((l) => (
        <label key={l.lineId} className="flex items-center gap-4 rounded-xl bg-white p-4 shadow">
          <span className="w-48 text-xl font-bold">{l.name}</span>
          <select
            data-testid={`unlock-select-${l.lineId}`}
            className={selectClass}
            value={state.save.unlockedUpTo[l.lineId] ?? 0}
            onChange={(e) => dispatch({ type: 'setUnlockedUpTo', lineId: l.lineId, n: Number(e.target.value) })}
          >
            <option value={0}>開けない</option>
            {l.stations.map((s, i) => (
              <option key={s.stationId} value={i + 1}>
                {i + 1}駅目（{s.name}）まで
              </option>
            ))}
          </select>
        </label>
      ))}
    </div>
  )
}

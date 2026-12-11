import { allLines, allQuestions } from '../../domain/customLines'
import { weakList } from '../../domain/parent'
import { useApp } from '../../state/AppState'
import { cell, head, percent } from './format'

/** にがて：3 回以上 答えた問題を 正答率の 低い順に 20 件 */
export function WeakTab() {
  const { state, dispatch } = useApp()
  const list = weakList(state.save, allLines(state.save), allQuestions(state.save))
  const hidden = new Set(state.save.hiddenQuestionIds)
  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-2xl font-bold">にがて</h2>
      {list.length === 0 ? (
        <p className="rounded-xl bg-white p-4 text-slate-600 shadow">まだ ありません（3 回以上 答えた問題が 出ます）</p>
      ) : (
        <table className="w-full rounded-xl bg-white shadow">
          <thead>
            <tr>
              <th className={head}>問題</th>
              <th className={head}>駅</th>
              <th className={head}>正答率</th>
              <th className={head}>回数</th>
              <th className={head}></th>
            </tr>
          </thead>
          <tbody>
            {list.map((w) => (
              <tr key={w.statKey} data-testid="weak-row">
                <td className={cell}>{w.label}</td>
                <td className={cell}>{w.stationName ?? ''}</td>
                <td className={cell}>{percent(w.rate)}</td>
                <td className={cell}>{w.correct + w.wrong}回</td>
                <td className={cell}>
                  {w.hideableId && (
                    <label className="flex min-h-11 items-center gap-2">
                      <input
                        type="checkbox"
                        className="h-6 w-6"
                        data-testid={`weak-hide-${w.hideableId}`}
                        checked={hidden.has(w.hideableId)}
                        onChange={(e) => dispatch({ type: 'setQuestionHidden', id: w.hideableId!, hidden: e.target.checked })}
                      />
                      出さない
                    </label>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="text-sm text-slate-500">自動で作る問題は 種類ごとに まとめて 数えます。例の問題文を 出しています。</p>
    </div>
  )
}

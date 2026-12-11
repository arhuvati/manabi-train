import { useMemo, useState } from 'react'
import { allLines, allQuestions } from '../../domain/customLines'
import { questionLabel, questionRows, rate, templateExamples } from '../../domain/parent'
import { answerLabel } from '../../domain/quiz'
import { rubyPlain } from '../../domain/ruby'
import type { SaveData, Station } from '../../domain/types'
import { useApp } from '../../state/AppState'
import { cell, head, percent, selectClass } from './format'

/** 問題：駅ごとの 問題の一覧。list の駅は 1 問ずつ「出さない」に できる */
export function QuestionsTab() {
  const { state } = useApp()
  const lines = allLines(state.save)
  const [lineId, setLineId] = useState(lines[0].lineId)
  const line = lines.find((l) => l.lineId === lineId) ?? lines[0]
  const [stationId, setStationId] = useState(line.stations[0]?.stationId ?? '')
  const station = line.stations.find((s) => s.stationId === stationId) ?? line.stations[0]

  return (
    <div className="flex flex-col gap-4">
      <h2 className="text-2xl font-bold">問題</h2>
      <div className="flex flex-wrap gap-3">
        <select
          data-testid="q-line-select"
          className={selectClass}
          value={line.lineId}
          onChange={(e) => {
            const next = lines.find((l) => l.lineId === e.target.value)!
            setLineId(next.lineId)
            setStationId(next.stations[0]?.stationId ?? '')
          }}
        >
          {lines.map((l) => (
            <option key={l.lineId} value={l.lineId}>
              {l.name}
            </option>
          ))}
        </select>
        <select data-testid="q-station-select" className={selectClass} value={station?.stationId ?? ''} onChange={(e) => setStationId(e.target.value)}>
          {line.stations.map((s) => (
            <option key={s.stationId} value={s.stationId}>
              {s.name}
            </option>
          ))}
        </select>
      </div>
      {!station ? <p className="text-slate-500">まだ 駅が ありません</p> : <StationQuestions key={station.stationId} station={station} save={state.save} />}
    </div>
  )
}

function StationQuestions({ station, save }: { station: Station; save: SaveData }) {
  const { dispatch } = useApp()
  const examples = useMemo(() => templateExamples(station), [station])
  if (station.source.kind === 'mixed') {
    return <p className="rounded-xl bg-white p-4 text-slate-600 shadow">ふくしゅうの駅です。ほかの駅から まぜて出します（出さないに した問題は ここでも 出ません）。</p>
  }
  if (station.source.kind === 'generator') {
    return (
      <div className="flex flex-col gap-2">
        <p className="text-slate-600">この駅の問題は 自動で 作ります。種類ごとの 例と 正答率です（出さないには できません）。</p>
        <table className="w-full rounded-xl bg-white shadow">
          <thead>
            <tr>
              <th className={head}>例</th>
              <th className={head}>答え</th>
              <th className={head}>正答率</th>
            </tr>
          </thead>
          <tbody>
            {examples.map((e) => (
              <tr key={e.templateId}>
                <td className={cell}>{questionLabel(e.question)}</td>
                <td className={cell}>{rubyPlain(answerLabel(e.question))}</td>
                <td className={cell}>{percent(rate(save.stats[`gen:${station.stationId}:${e.templateId}`]))}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }
  const { available, rows } = questionRows(station, save, allQuestions(save))
  return (
    <div className="flex flex-col gap-2">
      <p data-testid="available-count" className={`text-lg font-bold ${available === 0 ? 'text-red-600' : ''}`}>
        出せる問題 {available} 問／全部で {rows.length} 問
      </p>
      <table className="w-full rounded-xl bg-white shadow">
        <thead>
          <tr>
            <th className={head}>出さない</th>
            <th className={head}>問題</th>
            <th className={head}>答え</th>
            <th className={head}>正答率</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} className={r.hidden ? 'text-slate-400' : ''}>
              <td className={cell}>
                <label className="flex min-h-11 min-w-11 items-center justify-center">
                <input
                  type="checkbox"
                  aria-label="出さない"
                  className="h-7 w-7"
                  data-testid={`hide-${r.id}`}
                  checked={r.hidden}
                  onChange={(e) => dispatch({ type: 'setQuestionHidden', id: r.id, hidden: e.target.checked })}
                />
                </label>
              </td>
              <td className={cell}>{r.text}</td>
              <td className={cell}>{r.answer}</td>
              <td className={cell}>{percent(r.rate)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

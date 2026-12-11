import { useEffect, useRef, useState } from 'react'
import { allLines, allQuestions, questionsUntilNextStation } from '../domain/customLines'
import { availableCount, buildQuiz, type QuizContext } from '../domain/quiz'
import { createRng, randomSeed } from '../domain/random'
import { totalStars } from '../domain/stars'
import { isStationUnlocked } from '../domain/unlock'
import { StationSign } from '../components/StationSign'
import { VehicleArt } from '../components/VehicleArt'
import { selectedCollectible } from '../domain/collection'
import { useApp } from '../state/AppState'

const starText = (n: number) => '★'.repeat(n) + '☆'.repeat(3 - n)

export function LineScreen(props: { lineId: string; focusStationId?: string }) {
  const { state, dispatch } = useApp()
  const lines = allLines(state.save)
  const line = lines.find((l) => l.lineId === props.lineId)!
  const total = totalStars(state.save, lines)
  const runnerId = selectedCollectible(state.save, lines).id
  const unlocked = line.stations.map((_, i) => isStationUnlocked(line, i, state.save, total))
  const lastOpen = unlocked.lastIndexOf(true)

  const focusIndex = props.focusStationId ? line.stations.findIndex((s) => s.stationId === props.focusStationId) : -1
  const [selected, setSelected] = useState<number | null>(focusIndex >= 0 ? focusIndex : null)

  const scrollTarget = useRef<HTMLButtonElement | null>(null)
  useEffect(() => {
    scrollTarget.current?.scrollIntoView({ inline: 'center', block: 'nearest' })
  }, [])

  const ctx = (): QuizContext => ({
    save: state.save,
    rng: createRng(randomSeed()),
    questions: allQuestions(state.save),
    lines,
    totalStars: total,
  })

  const centerIndex = selected ?? Math.max(lastOpen, 0)
  const selectedStation = selected !== null ? line.stations[selected] : null
  const canPlay = selectedStation ? availableCount(selectedStation, ctx()) > 0 : false

  return (
    <main className="flex min-h-dvh flex-col gap-4 p-6">
      <header className="flex items-center gap-4">
        <button
          type="button"
          data-testid="home-button"
          className="min-h-16 rounded-2xl bg-white px-6 text-2xl shadow"
          onClick={() => dispatch({ type: 'goHome' })}
        >
          ◀ ホームへ
        </button>
        <div>
          {line.nameKana !== line.name && <div className="text-sm text-slate-500">{line.nameKana}</div>}
          <h1 className="text-3xl font-bold">{line.name}</h1>
        </div>
      </header>

      <div className="overflow-x-auto pb-4">
        <ol className="relative flex w-max items-start gap-2 px-[40vw] pt-4">
          <div className="absolute left-0 right-0 top-[52px] h-3 rounded" style={{ backgroundColor: line.color }} aria-hidden />
          {line.stations.map((s, i) => {
            const open = unlocked[i]
            const stars = state.save.stars[s.stationId] ?? 0
            return (
              <li key={s.stationId} className="relative flex w-28 flex-col items-center">
                <button
                  type="button"
                  ref={i === centerIndex ? scrollTarget : undefined}
                  data-testid={`station-${s.stationId}`}
                  disabled={!open}
                  className={`flex min-h-16 w-28 flex-col items-center rounded-2xl p-1 ${selected === i ? 'bg-yellow-200' : ''} ${open ? '' : 'opacity-50'}`}
                  onClick={() => setSelected(i)}
                >
                  <span
                    className="flex h-16 w-16 items-center justify-center rounded-full border-8 bg-white text-2xl"
                    style={{ borderColor: line.color }}
                  >
                    {!open ? '🔒' : i === lastOpen ? <VehicleArt id={runnerId} size={52} /> : ''}
                  </span>
                  {stars >= 1 && (
                    <span
                      data-testid={`stamp-${s.stationId}`}
                      className="absolute top-0 right-1 flex h-9 w-9 rotate-12 items-center justify-center rounded-full border-[3px] border-red-500 bg-white text-xs font-bold text-red-500"
                      aria-label="スタンプ"
                    >
                      クリア
                    </span>
                  )}
                  {s.nameKana !== s.name && <span className="mt-1 text-xs text-slate-500">{s.nameKana}</span>}
                  <span className="text-lg font-bold leading-tight">{s.name}</span>
                  <span className="text-lg text-amber-500">{starText(stars)}</span>
                </button>
              </li>
            )
          })}
        </ol>
      </div>

      {line.kind === 'custom' && (
        <p data-testid="next-station-hint" className="text-center text-2xl text-slate-600">
          あと {questionsUntilNextStation(state.save, line.lineId)}もんで えきが できるよ
        </p>
      )}

      {selected === null && line.stations.length > 0 && <p className="text-center text-3xl text-slate-500">えきを えらんでね</p>}

      {selectedStation && selected !== null && (
        <section className="mx-auto flex w-full max-w-xl flex-col gap-4">
          <StationSign line={line} index={selected} />
          {canPlay ? (
            <button
              type="button"
              data-testid="depart-button"
              className="min-h-20 rounded-full bg-orange-500 text-4xl font-bold text-white shadow-lg active:scale-95"
              onClick={() =>
                dispatch({
                  type: 'startQuiz',
                  lineId: line.lineId,
                  stationId: selectedStation.stationId,
                  items: buildQuiz(selectedStation, ctx()),
                  practice: false,
                })
              }
            >
              しゅっぱつ！
            </button>
          ) : (
            <p className="rounded-2xl bg-white p-4 text-center text-3xl text-slate-500">じゅんび ちゅう</p>
          )}
        </section>
      )}
    </main>
  )
}

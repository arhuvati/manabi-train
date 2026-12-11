import confetti from 'canvas-confetti'
import { useEffect, useState } from 'react'
import { player } from '../audio/sound'
import { speaker } from '../audio/speech'
import { UnlockCelebration, type UnlockItem } from '../components/UnlockCelebration'
import { findStation } from '../data/areas/kansai'
import { allLines } from '../domain/customLines'
import { newlyCollected } from '../domain/collection'
import { totalStars } from '../domain/stars'
import { isStationUnlocked, newlyOpenedStations } from '../domain/unlock'
import { useApp } from '../state/AppState'

export function ResultScreen() {
  const { state, dispatch } = useApp()
  const r = state.result
  const { sound, autoSpeak } = state.save.settings
  // 駅が終わったときの save と 終わる前の ★を比べて、増えた なかま → 開いた新幹線の駅 の順に見せる（画面を開いたときに 1 回だけ計算）
  const [unlocks, setUnlocks] = useState<UnlockItem[]>(() => {
    if (!r) return []
    const lines = allLines(state.save)
    // おとなが とく線の★は 合計に入らないので、なかま・新幹線の演出は出さない
    if (lines.find((l) => l.lineId === r.lineId)?.solver === 'adult') return []
    const before = { ...state.save, stars: r.starsBefore }
    return [
      ...newlyCollected(before, state.save, lines).map((c): UnlockItem => ({ kind: 'collectible', c })),
      ...newlyOpenedStations(before, state.save, lines).map((station): UnlockItem => ({ kind: 'station', station })),
    ]
  })
  const cleared = !!r && !r.practice && r.stars >= 1

  useEffect(() => {
    if (!cleared) return
    if (sound) player.play('clear')
    if (autoSpeak && unlocks.length === 0) speaker.speak('えき クリア！')
    void confetti({ particleCount: 120, spread: 80, origin: { y: 0.6 } })
    const t = window.setTimeout(() => {
      void confetti({ particleCount: 60, angle: 60, spread: 60, origin: { x: 0, y: 0.7 } })
      void confetti({ particleCount: 60, angle: 120, spread: 60, origin: { x: 1, y: 0.7 } })
    }, 400)
    return () => window.clearTimeout(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  if (!r) return null
  const lines = allLines(state.save)
  const found = findStation(lines, r.stationId)
  const total = totalStars(state.save, lines)
  const next = found ? found.line.stations[found.index + 1] : undefined
  const nextOpen = found && next ? isStationUnlocked(found.line, found.index + 1, state.save, total) : false

  const title = r.practice ? 'れんしゅう おわり！' : r.stars >= 1 ? 'えき クリア！' : 'もういちど ちょうせん しよう'
  const btn = 'min-h-20 rounded-full px-10 text-3xl font-bold shadow-lg active:scale-95'

  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-8 p-6 text-center">
      <h1 className="text-5xl font-bold">{title}</h1>
      {found && <p className="text-2xl">{found.station.nameKana === found.station.name ? found.station.name : `${found.station.name}（${found.station.nameKana}）`}</p>}
      {cleared && found && (
        <div data-testid="result-stamp" className="stamp-press flex h-36 w-36 flex-col items-center justify-center rounded-full border-[6px] border-red-500 text-red-500">
          <span className="text-sm font-bold">{found.line.name}</span>
          <span className="text-3xl font-bold leading-tight">{found.station.name}</span>
          <span className="text-sm font-bold">えき クリア</span>
        </div>
      )}
      <p data-testid="result-stars" className="text-8xl text-amber-400" aria-label={`ほし ${r.stars}こ`}>
        {'★'.repeat(r.stars) + '☆'.repeat(3 - r.stars)}
      </p>
      <p className="text-3xl">
        {r.total}もん ちゅう {r.correct}もん せいかい
      </p>
      <div className="flex flex-wrap justify-center gap-4">
        {r.wrongItems.length > 0 && (
          <button
            type="button"
            data-testid="retry-wrong-button"
            className={`${btn} bg-white`}
            onClick={() => dispatch({ type: 'startQuiz', lineId: r.lineId, stationId: r.stationId, items: r.wrongItems, practice: true })}
          >
            まちがえた もんだいを もういちど
          </button>
        )}
        <button
          type="button"
          data-testid="next-station-button"
          className={`${btn} bg-orange-500 text-white`}
          onClick={() =>
            dispatch(nextOpen && next ? { type: 'openLine', lineId: r.lineId, focusStationId: next.stationId } : { type: 'openLine', lineId: r.lineId })
          }
        >
          つぎの えきへ
        </button>
        <button type="button" data-testid="home-button" className={`${btn} bg-white`} onClick={() => dispatch({ type: 'goHome' })}>
          ホームへ
        </button>
      </div>
      {unlocks.length > 0 && (
        <UnlockCelebration
          items={unlocks}
          sound={sound}
          autoSpeak={autoSpeak}
          onRide={(id) => dispatch({ type: 'selectTrain', id })}
          onDone={() => setUnlocks([])}
        />
      )}
    </main>
  )
}

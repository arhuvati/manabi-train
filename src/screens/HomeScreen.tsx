import { LongPressButton } from '../components/LongPressButton'
import { RouteMap } from '../components/RouteMap'
import { VehicleArt } from '../components/VehicleArt'
import { builtInLines } from '../data/areas/kansai'
import { allLines, buildCustomLines } from '../domain/customLines'
import { selectedCollectible } from '../domain/collection'
import { totalStars } from '../domain/stars'
import { isStationUnlocked } from '../domain/unlock'
import { useApp } from '../state/AppState'

export function HomeScreen() {
  const { state, dispatch } = useApp()
  const stars = totalStars(state.save, allLines(state.save))
  const customLines = buildCustomLines(state.save)
  const autoSpeak = state.save.settings.autoSpeak
  const runner = selectedCollectible(state.save, allLines(state.save))
  // 1 駅目も まだ開いていない路線（はじめは 新幹線）は 点線と 🔒
  const locked = new Set(builtInLines.filter((l) => !isStationUnlocked(l, 0, state.save, stars)).map((l) => l.lineId))

  return (
    <main className="flex min-h-dvh flex-col gap-4 p-6">
      <header className="flex items-center gap-6">
        <div className="text-4xl font-bold" aria-label={`ほし ${stars}こ`}>
          ⭐ {stars}
        </div>
        <div className="flex items-center gap-2 rounded-2xl bg-white px-4 py-1 shadow">
          <VehicleArt id={runner.id} size={88} />
          <span className="text-xl font-bold">{runner.name}</span>
        </div>
        <button
          type="button"
          data-testid="autospeak-toggle"
          className="ml-auto min-h-16 rounded-2xl bg-white px-6 text-2xl shadow"
          onClick={() => dispatch({ type: 'toggleAutoSpeak' })}
        >
          {autoSpeak ? '🔊 よみあげ ON' : '🔇 よみあげ OFF'}
        </button>
        {/* 保護者画面の入口：3 秒 長押し */}
        <LongPressButton testId="parent-button" label="保護者画面（3秒 長押し）" onLongPress={() => dispatch({ type: 'openPasscode' })}>
          🔧
        </LongPressButton>
      </header>
      <h1 className="text-3xl font-bold">どの せんに のる？</h1>
      {/* 路線図は 画面の高さに おさまる大きさまで（下の ボタンが かくれないように） */}
      <div className="mx-auto w-full" style={{ maxWidth: 'calc((100dvh - 360px) * 1000 / 560)' }}>
        <RouteMap runnerId={runner.id} locked={locked} onOpen={(lineId) => dispatch({ type: 'openLine', lineId })} />
      </div>
      {customLines.length > 0 && (
        <div className="flex flex-wrap justify-center gap-3">
          {customLines.map((l) => (
            <button
              key={l.lineId}
              type="button"
              data-testid={`custom-line-${l.lineId}`}
              className="flex min-h-16 max-w-80 items-center gap-3 rounded-2xl bg-white py-2 pr-6 pl-3 text-2xl font-bold shadow active:scale-95"
              onClick={() => dispatch({ type: 'openLine', lineId: l.lineId })}
            >
              <span className="h-10 w-3 shrink-0 rounded-full" style={{ backgroundColor: l.color }} aria-hidden />
              <span className="truncate">🏠 {l.name}</span>
            </button>
          ))}
        </div>
      )}
      <div className="flex flex-wrap justify-center gap-4">
        <button
          type="button"
          data-testid="collection-button"
          className="min-h-20 rounded-full bg-white px-10 text-3xl font-bold shadow-lg active:scale-95"
          onClick={() => dispatch({ type: 'openCollection' })}
        >
          🚃 でんしゃ コレクション
        </button>
        <button
          type="button"
          data-testid="make-button"
          className="min-h-20 rounded-full bg-white px-10 text-3xl font-bold shadow-lg active:scale-95"
          onClick={() => dispatch({ type: 'openMake' })}
        >
          🛠 もんだいを つくる
        </button>
      </div>
    </main>
  )
}

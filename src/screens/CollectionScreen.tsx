import { VehicleArt } from '../components/VehicleArt'
import { builtInLines, findStation } from '../data/areas/kansai'
import { allLines } from '../domain/customLines'
import { collectibles, type Collectible } from '../data/trains'
import { isCollected, selectedCollectible, vehicleStationIds } from '../domain/collection'
import { totalStars } from '../domain/stars'
import { useApp } from '../state/AppState'

/** まだ なかまでないときの ヒント */
function hint(c: Collectible): string {
  if ('totalStars' in c.unlock) return `ほし ${c.unlock.totalStars}こで なかまに なるよ`
  const names = vehicleStationIds(c.unlock.vehicle, builtInLines).map((id) => findStation(builtInLines, id)?.station.nameKana ?? '')
  return `${names.join('・')}で ほしを とると なかまに なるよ`
}

export function CollectionScreen() {
  const { state, dispatch } = useApp()
  const lines = allLines(state.save)
  const total = totalStars(state.save, lines)
  const selected = selectedCollectible(state.save, lines).id

  const section = (title: string, kind: Collectible['kind']) => (
    <section className="flex flex-col gap-3">
      <h2 className="text-3xl font-bold">{title}</h2>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {collectibles
          .filter((c) => c.kind === kind)
          .map((c) => {
            const have = isCollected(c, state.save, lines, total)
            const on = have && c.id === selected
            return (
              <button
                key={c.id}
                type="button"
                data-testid={`collect-${c.id}`}
                disabled={!have}
                className={`flex min-h-40 flex-col items-center justify-center gap-2 rounded-3xl bg-white p-3 shadow active:scale-[0.98] disabled:active:scale-100 ${
                  on ? 'ring-8 ring-orange-400' : ''
                }`}
                onClick={() => dispatch({ type: 'selectTrain', id: c.id })}
              >
                <VehicleArt id={c.id} size={150} silhouette={!have} />
                {have ? (
                  <span className="flex flex-col items-center text-2xl font-bold">
                    {c.name}
                    {on && <span className="text-xl text-orange-500">のってる！</span>}
                  </span>
                ) : (
                  <span className="text-lg text-slate-500">{hint(c)}</span>
                )}
              </button>
            )
          })}
      </div>
    </section>
  )

  return (
    <main className="flex min-h-dvh flex-col gap-6 p-6">
      <header className="flex items-center gap-4">
        <button
          type="button"
          data-testid="home-button"
          className="min-h-16 rounded-2xl bg-white px-6 text-2xl shadow"
          onClick={() => dispatch({ type: 'goHome' })}
        >
          ◀ ホームへ
        </button>
        <h1 className="text-4xl font-bold">でんしゃ コレクション</h1>
        <span className="ml-auto text-3xl font-bold">⭐ {total}</span>
      </header>
      <p className="text-2xl">のりたい でんしゃを えらんでね</p>
      {section('でんしゃ', 'train')}
      {section('はたらく くるま', 'vehicle')}
    </main>
  )
}

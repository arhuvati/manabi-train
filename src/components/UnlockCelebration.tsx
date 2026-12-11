import { useEffect, useState } from 'react'
import { player } from '../audio/sound'
import { speaker } from '../audio/speech'
import type { Collectible } from '../data/trains'
import type { Station } from '../domain/types'
import { VehicleArt } from './VehicleArt'

export type UnlockItem = { kind: 'collectible'; c: Collectible } | { kind: 'station'; station: Station }

const unlockText = (item: UnlockItem) =>
  item.kind === 'collectible' ? `${item.c.name}が なかまに なったよ！` : `しんかんせん ${item.station.nameKana}えきが ひらいたよ！`

/** なかま・新幹線の駅が増えたことを 1 枚ずつ見せる */
export function UnlockCelebration(props: {
  items: UnlockItem[]
  sound: boolean
  autoSpeak: boolean
  onRide: (id: string) => void
  onDone: () => void
}) {
  const { items, sound, autoSpeak, onRide, onDone } = props
  const [index, setIndex] = useState(0)
  const item = items[index]

  useEffect(() => {
    if (!item) return
    if (sound) player.play('unlock')
    if (autoSpeak) speaker.speak(unlockText(item))
  }, [item, sound, autoSpeak])

  if (!item) return null
  const next = () => (index + 1 < items.length ? setIndex(index + 1) : onDone())
  const btn = 'min-h-20 rounded-full px-12 text-3xl font-bold shadow-lg active:scale-95'

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center bg-slate-900/60 p-6">
      <div data-testid="unlock-card" className="unlock-pop flex w-full max-w-2xl flex-col items-center gap-6 rounded-[2.5rem] bg-white p-10 text-center shadow-2xl">
        <p className="text-2xl font-bold text-orange-500">🎉 やったね！</p>
        {item.kind === 'collectible' ? (
          <VehicleArt id={item.c.id} size={320} />
        ) : (
          <div className="text-9xl" aria-hidden>
            🚄
          </div>
        )}
        <p className="text-4xl font-bold leading-snug">{unlockText(item)}</p>
        <div className="flex flex-wrap justify-center gap-4">
          {item.kind === 'collectible' && (
            <button
              type="button"
              data-testid="unlock-ride"
              className={`${btn} bg-orange-500 text-white`}
              onClick={() => {
                onRide(item.c.id)
                next()
              }}
            >
              のる！
            </button>
          )}
          <button type="button" data-testid="unlock-next" className={`${btn} bg-sky-100`} onClick={next}>
            つぎへ
          </button>
        </div>
      </div>
    </div>
  )
}

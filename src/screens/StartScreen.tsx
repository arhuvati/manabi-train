import { player } from '../audio/sound'
import { speaker } from '../audio/speech'
import { useApp } from '../state/AppState'

export function StartScreen() {
  const { dispatch } = useApp()
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-10 p-8">
      <h1 className="text-5xl font-bold tracking-wider text-sky-800">まなびれっしゃ</h1>
      <div className="text-8xl" aria-hidden>
        🚃
      </div>
      <button
        type="button"
        data-testid="start-button"
        className="min-h-24 rounded-full bg-orange-500 px-16 text-4xl font-bold text-white shadow-lg active:scale-95"
        onClick={() => {
          // iPad は 最初のタップの中でないと 読み上げと音が 使えるようにならない
          speaker.unlock()
          player.unlock()
          dispatch({ type: 'start' })
        }}
      >
        しゅっぱつ！
      </button>
    </main>
  )
}

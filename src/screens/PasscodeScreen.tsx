import { useState } from 'react'
import { NumberPad } from '../components/NumberPad'
import { checkPasscode, makePasscode } from '../domain/parent'
import { useApp } from '../state/AppState'

/** 保護者画面の 入口：6〜9 の かけ算。まちがえたら 別の問題 */
export function PasscodeScreen() {
  const { dispatch } = useApp()
  const [code, setCode] = useState(() => makePasscode(Math.random))
  const [tries, setTries] = useState(0)

  const submit = (value: string) => {
    if (checkPasscode(code, value)) {
      dispatch({ type: 'openParent' })
      return
    }
    setCode(makePasscode(Math.random))
    setTries((n) => n + 1)
  }

  return (
    <main className="flex min-h-dvh flex-col items-center gap-6 p-6">
      <header className="flex w-full items-center">
        <button
          type="button"
          data-testid="passcode-back"
          className="min-h-12 rounded-xl bg-white px-5 text-lg font-bold shadow"
          onClick={() => dispatch({ type: 'goHome' })}
        >
          ← もどる
        </button>
      </header>
      <h1 className="text-2xl font-bold">保護者用：答えを入れてください</h1>
      <p data-testid="passcode-question" className="text-5xl font-bold">
        {code.a} × {code.b} = ?
      </p>
      {tries > 0 && (
        <p data-testid="passcode-wrong" className="text-lg font-bold text-red-600">
          ちがいます。別の問題です。
        </p>
      )}
      <NumberPad key={tries} disabled={false} onSubmit={submit} submitLabel="決定" />
    </main>
  )
}

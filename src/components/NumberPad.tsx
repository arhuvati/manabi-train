import { useState } from 'react'
import { appendDigit, canSubmit, deleteDigit } from './numberPadLogic'

/** テンキー：0〜9・けす・こたえる。答えたあとは押せない。submitLabel で「こたえる」を変えられる */
export function NumberPad(props: { disabled: boolean; onSubmit: (value: string) => void; submitLabel?: string }) {
  const [value, setValue] = useState('')
  const { disabled, onSubmit } = props
  const base = 'min-h-20 rounded-2xl font-bold shadow active:scale-95 disabled:opacity-40 disabled:active:scale-100'
  const key = `${base} bg-white text-4xl`
  return (
    <div className="mx-auto flex w-full max-w-md flex-col gap-3">
      <div className="min-h-20 rounded-2xl border-4 border-slate-300 bg-white text-center text-6xl leading-[4.5rem]" data-testid="numpad-value">
        {value || ' '}
      </div>
      <div className="grid grid-cols-3 gap-3">
        {['7', '8', '9', '4', '5', '6', '1', '2', '3'].map((d) => (
          <button key={d} type="button" data-testid={`numpad-${d}`} disabled={disabled} className={key} onClick={() => setValue((v) => appendDigit(v, d))}>
            {d}
          </button>
        ))}
        <button type="button" data-testid="numpad-del" disabled={disabled} className={`${base} bg-white text-2xl`} onClick={() => setValue(deleteDigit)}>
          けす
        </button>
        <button type="button" data-testid="numpad-0" disabled={disabled} className={key} onClick={() => setValue((v) => appendDigit(v, '0'))}>
          0
        </button>
        <button
          type="button"
          data-testid="numpad-ok"
          disabled={disabled || !canSubmit(value)}
          className={`${base} bg-orange-500 text-2xl text-white`}
          onClick={() => onSubmit(value)}
        >
          {props.submitLabel ?? 'こたえる'}
        </button>
      </div>
    </div>
  )
}

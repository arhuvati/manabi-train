import { useEffect, useRef, useState, type ReactNode } from 'react'

/** 押し続けると 輪が満ちて ms 後に onLongPress。途中で離すと 何も起きない（子どもが うっかり入らないように） */
export function LongPressButton(props: { ms?: number; onLongPress: () => void; testId: string; label: string; children: ReactNode }) {
  const ms = props.ms ?? 3000
  const [pressing, setPressing] = useState(false)
  const timer = useRef<number | null>(null)
  const onLongPress = useRef(props.onLongPress)
  useEffect(() => {
    onLongPress.current = props.onLongPress
  })

  const stop = () => {
    if (timer.current !== null) window.clearTimeout(timer.current)
    timer.current = null
    setPressing(false)
  }
  const start = () => {
    stop()
    setPressing(true)
    timer.current = window.setTimeout(() => {
      timer.current = null
      setPressing(false)
      onLongPress.current()
    }, ms)
  }
  useEffect(() => stop, [])

  const r = 26
  const len = 2 * Math.PI * r
  return (
    <button
      type="button"
      data-testid={props.testId}
      aria-label={props.label}
      className="relative flex h-16 w-16 select-none items-center justify-center rounded-full bg-white text-3xl shadow"
      style={{ touchAction: 'none', WebkitTouchCallout: 'none' }}
      onPointerDown={start}
      onPointerUp={stop}
      onPointerLeave={stop}
      onPointerCancel={stop}
      onContextMenu={(e) => e.preventDefault()}
    >
      <svg className="pointer-events-none absolute inset-0 -rotate-90" viewBox="0 0 64 64" aria-hidden>
        <circle
          cx="32"
          cy="32"
          r={r}
          fill="none"
          stroke="#f97316"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={len}
          strokeDashoffset={pressing ? 0 : len}
          style={{ transition: pressing ? `stroke-dashoffset ${ms}ms linear` : 'none' }}
        />
      </svg>
      <span className="pointer-events-none">{props.children}</span>
    </button>
  )
}

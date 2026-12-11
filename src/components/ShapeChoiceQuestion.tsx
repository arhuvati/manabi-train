import type { ShapeChoiceQuestion as Q } from '../domain/types'
import { japanMap } from '../maps/japanMap'
import { ChoiceQuestion } from './ChoiceQuestion'

/** かげ あて：1 県の形だけを 大きく黒い かげで出し、答えたら色をつける */
export function ShapeChoiceQuestion(props: { q: Q; given: string | null; onAnswer: (choice: string) => void }) {
  const { q, given, onAnswer } = props
  const pref = japanMap.prefs.find((p) => p.id === q.shapeOf)!
  const [x, y, w, h] = pref.bbox
  const side = Math.max(w, h) * 1.15
  const box = [x + w / 2 - side / 2, y + h / 2 - side / 2, side, side].join(' ')
  return (
    <div className="grid min-h-0 flex-1 grid-cols-2 items-center gap-6">
      <div data-testid="shape-view" className="flex h-full max-h-[440px] items-center justify-center rounded-3xl bg-white p-4 shadow">
        <svg viewBox={box} className="h-full w-full">
          <path d={pref.d} fill={given === null ? '#334155' : '#4ade80'} className="transition-colors duration-500" />
        </svg>
      </div>
      <ChoiceQuestion choices={q.choices} answer={q.answer} given={given} onAnswer={onAnswer} />
    </div>
  )
}

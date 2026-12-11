import { choiceTextSize } from '../screens/quizText'
import { RubyText } from './RubyText'

/** 文字の4択。答えたあとは押せない。正解は緑、えらんだ不正解は赤 */
export function ChoiceQuestion(props: {
  choices: string[]
  answer: string
  given: string | null
  onAnswer: (choice: string) => void
}) {
  const { choices, answer, given, onAnswer } = props
  const answered = given !== null
  const size = choiceTextSize(choices)
  return (
    <div className="grid grid-cols-2 gap-4">
      {choices.map((c, i) => {
        let color = 'bg-white'
        if (answered && c === answer) color = 'bg-green-300'
        else if (answered && c === given) color = 'bg-red-300'
        return (
          <button
            key={`${i}-${c}`}
            type="button"
            data-testid={`choice-${i}`}
            disabled={answered}
            className={`min-h-24 rounded-3xl px-2 ${size} font-bold shadow active:scale-95 disabled:active:scale-100 ${color}`}
            onClick={() => onAnswer(c)}
          >
            <RubyText text={c} />
          </button>
        )
      })}
    </div>
  )
}

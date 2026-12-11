import { useEffect, useRef } from 'react'
import { feedbackSpeech, questionSpeech, speaker } from '../audio/speech'
import { player } from '../audio/sound'
import { allLines } from '../domain/customLines'
import { selectedCollectible } from '../domain/collection'
import { answerLabel, isCorrect } from '../domain/quiz'
import { RubyText } from '../components/RubyText'
import { textSizeFor } from './quizText'
import { ChoiceQuestion } from '../components/ChoiceQuestion'
import { MapTapQuestion } from '../components/MapTapQuestion'
import { NumberPad } from '../components/NumberPad'
import { ShapeChoiceQuestion } from '../components/ShapeChoiceQuestion'
import { ProgressTrack } from '../components/ProgressTrack'
import { useApp } from '../state/AppState'

export function QuizScreen() {
  const { state, dispatch } = useApp()
  const session = state.session
  const { autoSpeak, sound } = state.save.settings
  const current = session?.items[session.index]?.question
  const feedbackTimer = useRef<number | undefined>(undefined)

  // 問題が出たら 読む（自動読み上げ ON のとき）。次の問題へ進んだら 前の解説の読み上げ予約は消す
  useEffect(() => {
    window.clearTimeout(feedbackTimer.current)
    if (current && autoSpeak) speaker.speak(questionSpeech(current))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current])

  useEffect(
    () => () => {
      window.clearTimeout(feedbackTimer.current)
      speaker.stop()
    },
    [],
  )

  if (!session) return null
  const item = session.items[session.index]
  const q = item.question
  const record = session.answers[session.index] ?? null
  const color = allLines(state.save).find((l) => l.lineId === session.lineId)?.color ?? '#0072BC'
  const answer = (given: string) => {
    if (record) return
    const ok = isCorrect(q, given)
    if (sound) player.play(ok ? 'correct' : 'wrong')
    if (autoSpeak) feedbackTimer.current = window.setTimeout(() => speaker.speak(feedbackSpeech(q, ok)), 350)
    dispatch({ type: 'answer', given, at: new Date().toISOString() })
  }

  const isMap = q.type === 'map_tap' || q.type === 'shape_choice'
  const textSize = textSizeFor(q)
  const praise = q.type === 'map_tap' && q.successText ? `⭕ せいかい！ ${q.vehicle ?? ''} ${q.successText}` : '⭕ せいかい！'

  return (
    <main className={`flex flex-col gap-4 p-6 ${isMap ? 'h-dvh' : 'min-h-dvh gap-6'}`}>
      <ProgressTrack index={session.index} total={session.items.length} color={color} runnerId={selectedCollectible(state.save, allLines(state.save)).id} />

      <section className={`relative rounded-3xl bg-white px-24 text-center shadow ${isMap ? 'py-3' : 'py-6'}`}>
        <p data-testid="question-text" className={`${textSize} font-bold ruby-text`}>
          <RubyText text={q.text} />
        </p>
        <button
          type="button"
          data-testid="speak-button"
          aria-label="もういちど よむ"
          className="absolute top-1/2 right-3 flex h-16 w-16 -translate-y-1/2 items-center justify-center rounded-full bg-sky-100 text-3xl active:scale-95"
          onClick={() => speaker.speak(questionSpeech(q))}
        >
          🔊
        </button>
        {q.type === 'choice' && q.display && (
          <p data-testid="question-display" className="mt-4 text-8xl font-bold ruby-text">
            <RubyText text={q.display} />
          </p>
        )}
      </section>

      {q.type === 'choice' && (
        <ChoiceQuestion choices={q.choices} answer={q.answer} given={record?.given ?? null} onAnswer={answer} />
      )}
      {q.type === 'number_input' && <NumberPad key={session.index} disabled={record !== null} onSubmit={answer} />}
      {q.type === 'map_tap' && <MapTapQuestion key={session.index} q={q} given={record?.given ?? null} onAnswer={answer} />}
      {q.type === 'shape_choice' && (
        <ShapeChoiceQuestion key={session.index} q={q} given={record?.given ?? null} onAnswer={answer} />
      )}

      {record && (
        <section className={isMap ? 'flex items-center gap-6' : 'flex flex-col items-center gap-4'}>
          <div className={isMap ? 'flex-1' : 'text-center'}>
            <p data-testid="feedback" className={`text-4xl font-bold ${record.correct ? 'text-green-600' : 'text-red-500'}`}>
              <RubyText text={record.correct ? praise : `ざんねん。こたえは ${answerLabel(q)}`} />
            </p>
            {'explanation' in q && q.explanation && (
              <p className="ruby-text mt-2 text-2xl">
                <RubyText text={q.explanation} />
              </p>
            )}
          </div>
          <button
            type="button"
            data-testid="next-button"
            className="min-h-20 shrink-0 rounded-full bg-orange-500 px-16 text-3xl font-bold text-white shadow-lg active:scale-95"
            onClick={() => dispatch({ type: 'next' })}
          >
            つぎへ
          </button>
        </section>
      )}
    </main>
  )
}

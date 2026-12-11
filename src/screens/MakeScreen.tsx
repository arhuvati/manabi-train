// もんだいを つくる（設計書 3章⑤）：ろせん → かたち → もんだいぶん → こたえ → せつめい → ほぞん →（5 問たまったら）えきの なまえ
import confetti from 'canvas-confetti'
import { useState, type ReactNode } from 'react'
import { player } from '../audio/sound'
import { NumberPad } from '../components/NumberPad'
import {
  CUSTOM_COLORS,
  STATION_SIZE,
  buildCustomLines,
  draftToQuestion,
  makeId,
  questionsUntilNextStation,
  validateDraft,
  type Draft,
  type DraftProblem,
} from '../domain/customLines'
import { useApp } from '../state/AppState'

type Step = 'line' | 'newLine' | 'kind' | 'text' | 'answer' | 'explain' | 'stationName' | 'done'

const PROBLEM_TEXT: Record<DraftProblem, string> = {
  text: 'もんだいを かいてね',
  answer: 'こたえを かいてね',
  wrongs: 'まちがいを 1つ かいてね',
  same: 'おなじ こたえが あるよ',
}

const BACK: Partial<Record<Step, Step>> = { newLine: 'line', kind: 'line', text: 'kind', answer: 'text', explain: 'answer' }

const TITLE: Record<Step, string> = {
  line: 'どの ろせんに いれる？',
  newLine: 'あたらしい ろせん',
  kind: 'どんな もんだい？',
  text: 'もんだいを かこう',
  answer: 'こたえを かこう',
  explain: 'せつめい',
  stationName: 'あたらしい えきが できた！',
  done: 'ほぞん したよ！',
}

const emptyChoice = (): Draft => ({ kind: 'choice', text: '', answer: '', wrongs: ['', '', ''], explanation: '' })
const emptyNumber = (): Draft => ({ kind: 'number', text: '', answer: '', explanation: '' })

const input = 'w-full rounded-2xl border-4 border-slate-300 bg-white px-4 py-3 text-3xl focus:border-orange-400 focus:outline-none'
const bigButton = 'min-h-20 rounded-full px-10 text-3xl font-bold shadow-lg active:scale-95 disabled:opacity-40 disabled:active:scale-100'

function Hints(props: { problems: DraftProblem[] }) {
  if (props.problems.length === 0) return null
  return (
    <ul className="text-center text-2xl text-orange-600">
      {props.problems.map((p) => (
        <li key={p}>{PROBLEM_TEXT[p]}</li>
      ))}
    </ul>
  )
}

export function MakeScreen() {
  const { state, dispatch } = useApp()
  const [step, setStep] = useState<Step>('line')
  const [lineId, setLineId] = useState<string | null>(null)
  const [draft, setDraft] = useState<Draft>(emptyChoice)
  const [newName, setNewName] = useState('')
  const [color, setColor] = useState(0)
  const [solver, setSolver] = useState<'child' | 'adult'>('child')
  const [madeStation, setMadeStation] = useState<number | null>(null)
  const [stationName, setStationName] = useState('')

  const lines = buildCustomLines(state.save)
  const problems = validateDraft(draft)
  const only = (...ps: DraftProblem[]) => problems.filter((p) => ps.includes(p))

  function save() {
    if (!lineId || problems.length > 0) return
    const before = questionsUntilNextStation(state.save, lineId)
    const stationsBefore = lines.find((l) => l.lineId === lineId)?.stations.length ?? 0
    dispatch({ type: 'addCustomQuestion', question: draftToQuestion(draft, makeId('custom-q-'), lineId, new Date().toISOString()) })
    if (before === 1) {
      if (state.save.settings.sound) player.play('unlock')
      void confetti({ particleCount: 100, spread: 80, origin: { y: 0.5 } })
      setMadeStation(stationsBefore + 1)
      setStationName('')
      setStep('stationName')
    } else {
      setMadeStation(null)
      setStep('done')
    }
  }

  let body: ReactNode
  switch (step) {
    case 'line':
      body = (
        <div className="flex flex-col items-center gap-4">
          {lines.map((l) => (
            <button
              key={l.lineId}
              type="button"
              data-testid={`make-line-${l.lineId}`}
              className="flex min-h-20 w-full max-w-xl items-center gap-4 rounded-3xl bg-white px-6 text-3xl font-bold shadow active:scale-95"
              onClick={() => {
                setLineId(l.lineId)
                setStep('kind')
              }}
            >
              <span className="h-12 w-4 shrink-0 rounded-full" style={{ backgroundColor: l.color }} aria-hidden />
              <span className="truncate">🏠 {l.name}</span>
            </button>
          ))}
          <button type="button" data-testid="make-new-line" className={`${bigButton} bg-orange-500 text-white`} onClick={() => setStep('newLine')}>
            ＋ あたらしい ろせん
          </button>
        </div>
      )
      break
    case 'newLine':
      body = (
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
          <label className="flex flex-col gap-2 text-2xl">
            なまえ
            <input data-testid="line-name-input" className={input} value={newName} maxLength={12} placeholder="おうち線" onChange={(e) => setNewName(e.target.value)} />
          </label>
          <div className="flex flex-col gap-2 text-2xl">
            いろ
            <div className="flex gap-3">
              {CUSTOM_COLORS.map((c, i) => (
                <button
                  key={c}
                  type="button"
                  data-testid={`color-${i}`}
                  aria-label={`いろ ${i + 1}`}
                  className={`h-16 w-16 rounded-full shadow ${color === i ? 'ring-8 ring-slate-700' : ''}`}
                  style={{ backgroundColor: c }}
                  onClick={() => setColor(i)}
                />
              ))}
            </div>
          </div>
          <div className="flex flex-col gap-2 text-2xl">
            だれが とく？
            <div className="flex gap-3">
              {(['child', 'adult'] as const).map((s) => (
                <button
                  key={s}
                  type="button"
                  data-testid={`solver-${s}`}
                  className={`min-h-16 flex-1 rounded-2xl text-2xl font-bold shadow ${solver === s ? 'bg-orange-200 ring-4 ring-orange-400' : 'bg-white'}`}
                  onClick={() => setSolver(s)}
                >
                  {s === 'child' ? 'こどもが とく' : 'おとなが とく'}
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            data-testid="line-create"
            disabled={newName.trim() === ''}
            className={`${bigButton} self-center bg-orange-500 text-white`}
            onClick={() => {
              const id = makeId('custom-')
              dispatch({ type: 'addCustomLine', line: { lineId: id, name: newName.trim(), color: CUSTOM_COLORS[color], solver, stationNames: [] } })
              setLineId(id)
              setNewName('')
              setStep('kind')
            }}
          >
            つくる
          </button>
        </div>
      )
      break
    case 'kind':
      body = (
        <div className="flex flex-wrap justify-center gap-6">
          <button
            type="button"
            data-testid="kind-choice"
            className="min-h-40 w-72 rounded-3xl bg-white text-3xl font-bold shadow active:scale-95"
            onClick={() => {
              setDraft(emptyChoice())
              setStep('text')
            }}
          >
            🔤 えらぶ もんだい
          </button>
          <button
            type="button"
            data-testid="kind-number"
            className="min-h-40 w-72 rounded-3xl bg-white text-3xl font-bold shadow active:scale-95"
            onClick={() => {
              setDraft(emptyNumber())
              setStep('text')
            }}
          >
            🔢 かずの もんだい
          </button>
        </div>
      )
      break
    case 'text':
      body = (
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
          <textarea data-testid="text-input" className={`${input} min-h-36`} value={draft.text} onChange={(e) => setDraft({ ...draft, text: e.target.value })} />
          <Hints problems={only('text')} />
          <button type="button" data-testid="text-next" disabled={only('text').length > 0} className={`${bigButton} self-center bg-orange-500 text-white`} onClick={() => setStep('answer')}>
            つぎへ
          </button>
        </div>
      )
      break
    case 'answer':
      body =
        draft.kind === 'choice' ? (
          <div className="mx-auto flex w-full max-w-2xl flex-col gap-3">
            <label className="flex items-center gap-3 text-3xl">
              ⭕
              <input data-testid="answer-input" className={input} value={draft.answer} placeholder="せいかい" onChange={(e) => setDraft({ ...draft, answer: e.target.value })} />
            </label>
            {draft.wrongs.map((w, i) => (
              <label key={i} className="flex items-center gap-3 text-3xl">
                ✖️
                <input
                  data-testid={`wrong-input-${i}`}
                  className={input}
                  value={w}
                  placeholder={i === 0 ? 'まちがい' : 'まちがい（なくても いいよ）'}
                  onChange={(e) => setDraft({ ...draft, wrongs: draft.wrongs.map((x, j) => (j === i ? e.target.value : x)) })}
                />
              </label>
            ))}
            <Hints problems={only('answer', 'wrongs', 'same')} />
            <button
              type="button"
              data-testid="answer-next"
              disabled={only('answer', 'wrongs', 'same').length > 0}
              className={`${bigButton} self-center bg-orange-500 text-white`}
              onClick={() => setStep('explain')}
            >
              つぎへ
            </button>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            <p className="text-center text-2xl">せいかいの かずを いれてね</p>
            <NumberPad
              disabled={false}
              submitLabel="きめる"
              onSubmit={(v) => {
                setDraft({ ...draft, answer: v })
                setStep('explain')
              }}
            />
          </div>
        )
      break
    case 'explain':
      body = (
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-4">
          <p className="text-center text-2xl text-slate-600">こたえの あとに でる おはなし（なくても いいよ）</p>
          {draft.kind === 'number' && <p className="text-center text-3xl font-bold">こたえ：{Number(draft.answer)}</p>}
          <textarea
            data-testid="explanation-input"
            className={`${input} min-h-28`}
            value={draft.explanation}
            onChange={(e) => setDraft({ ...draft, explanation: e.target.value })}
          />
          <Hints problems={problems} />
          <button type="button" data-testid="save-question" disabled={problems.length > 0} className={`${bigButton} self-center bg-orange-500 text-white`} onClick={save}>
            💾 ほぞん
          </button>
        </div>
      )
      break
    case 'stationName':
      body = (
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-4 text-center">
          <div className="unlock-pop text-8xl" aria-hidden>🚉</div>
          <p className="text-3xl">なまえを つけよう</p>
          <input
            data-testid="station-name-input"
            className={input}
            value={stationName}
            maxLength={10}
            placeholder={`えき ${madeStation ?? ''}`}
            onChange={(e) => setStationName(e.target.value)}
          />
          <div className="flex justify-center gap-4">
            <button
              type="button"
              data-testid="station-name-save"
              disabled={stationName.trim() === ''}
              className={`${bigButton} bg-orange-500 text-white`}
              onClick={() => {
                if (lineId && madeStation) dispatch({ type: 'nameCustomStation', lineId, n: madeStation, name: stationName.trim() })
                setStep('done')
              }}
            >
              つける
            </button>
            <button type="button" data-testid="station-name-skip" className={`${bigButton} bg-white`} onClick={() => setStep('done')}>
              あとで
            </button>
          </div>
        </div>
      )
      break
    case 'done':
      body = (
        <div className="flex flex-col items-center gap-6">
          {madeStation === null && lineId && (
            <p data-testid="make-hint" className="text-3xl">
              あと {questionsUntilNextStation(state.save, lineId)}もんで えきが できるよ
            </p>
          )}
          {madeStation !== null && <p className="text-3xl">{STATION_SIZE}もんで えきが 1つ できたよ！</p>}
          <button type="button" data-testid="make-more" className={`${bigButton} bg-orange-500 text-white`} onClick={() => setStep('kind')}>
            ✏️ もう 1もん つくる
          </button>
        </div>
      )
      break
  }

  const back = BACK[step]
  return (
    <main className="flex min-h-dvh flex-col gap-6 p-6">
      <header className="flex items-center gap-4">
        {back ? (
          <button type="button" data-testid="back-button" className="min-h-16 rounded-2xl bg-white px-6 text-2xl shadow" onClick={() => setStep(back)}>
            ◀ もどる
          </button>
        ) : null}
        <h1 className="text-3xl font-bold">🛠 {TITLE[step]}</h1>
        <button type="button" data-testid="home-button" className="ml-auto min-h-16 rounded-2xl bg-white px-6 text-2xl shadow" onClick={() => dispatch({ type: 'goHome' })}>
          ホームへ
        </button>
      </header>
      {body}
    </main>
  )
}

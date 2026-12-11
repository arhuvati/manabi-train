import { useState } from 'react'
import { CUSTOM_COLORS, STATION_SIZE, buildCustomLines, draftToQuestion, validateDraft, type Draft, type DraftProblem } from '../../domain/customLines'
import { questionToDraft } from '../../domain/parent'
import type { CustomLine, CustomQuestion } from '../../domain/types'
import { useApp } from '../../state/AppState'

const input = 'min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 text-lg'
const smallButton = 'min-h-11 rounded-lg px-4 font-bold'

const PROBLEM_TEXT: Record<DraftProblem, string> = {
  text: '問題文を 入れてください',
  answer: '答えを 入れてください（かずは 0〜999）',
  wrongs: 'まちがいを 1 つ以上 入れてください',
  same: '同じ 答えが あります',
}

type Confirm = { message: string; onYes: () => void }

/** 特別路線の管理：名前・色・答える人・駅の名前・問題の 直し・消す */
export function CustomTab() {
  const { state, dispatch } = useApp()
  const [confirm, setConfirm] = useState<Confirm | null>(null)
  const lines = state.save.customLines

  return (
    <div className="flex flex-col gap-6">
      <h2 className="text-2xl font-bold">特別路線</h2>
      {lines.length === 0 ? (
        <div className="flex flex-col items-start gap-3 rounded-xl bg-white p-4 shadow">
          <p className="text-slate-600">まだ ありません。お子さんと いっしょに 作れます。</p>
          <button type="button" data-testid="go-make" className={`${smallButton} bg-orange-500 text-white`} onClick={() => dispatch({ type: 'openMake' })}>
            問題を 作る画面へ
          </button>
        </div>
      ) : (
        lines.map((l) => <LineCard key={l.lineId} line={l} onConfirm={setConfirm} />)
      )}
      {confirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-6" role="dialog" aria-modal>
          <div className="flex max-w-lg flex-col gap-4 rounded-2xl bg-white p-6 shadow-xl">
            <p className="text-lg whitespace-pre-line">{confirm.message}</p>
            <div className="flex justify-end gap-3">
              <button type="button" data-testid="confirm-no" className={`${smallButton} bg-slate-200`} onClick={() => setConfirm(null)}>
                いいえ
              </button>
              <button
                type="button"
                data-testid="confirm-yes"
                className={`${smallButton} bg-red-600 text-white`}
                onClick={() => {
                  confirm.onYes()
                  setConfirm(null)
                }}
              >
                はい、消す
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function LineCard({ line, onConfirm }: { line: CustomLine; onConfirm: (c: Confirm) => void }) {
  const { state, dispatch } = useApp()
  const [name, setName] = useState(line.name)
  const [editing, setEditing] = useState<string | null>(null)
  const built = buildCustomLines(state.save).find((l) => l.lineId === line.lineId)
  const stationCount = built?.stations.length ?? 0
  const questions = state.save.customQuestions
    .filter((q) => q.lineId === line.lineId)
    .sort((a, b) => (a.createdAt < b.createdAt ? -1 : a.createdAt > b.createdAt ? 1 : 0))

  return (
    <div className="flex flex-col gap-4 rounded-xl bg-white p-4 shadow">
      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2">
          <span className="shrink-0 whitespace-nowrap font-bold">名前</span>
          <input
            data-testid={`custom-name-${line.lineId}`}
            className={`${input} w-56`}
            value={name}
            maxLength={12}
            onChange={(e) => {
              setName(e.target.value)
              const trimmed = e.target.value.trim()
              if (trimmed) dispatch({ type: 'updateCustomLine', lineId: line.lineId, patch: { name: trimmed } })
            }}
          />
        </label>
        <div className="flex items-center gap-2">
          <span className="shrink-0 whitespace-nowrap font-bold">色</span>
          {CUSTOM_COLORS.map((c, i) => (
            <button
              key={c}
              type="button"
              data-testid={`custom-color-${line.lineId}-${i}`}
              aria-label={`色 ${i + 1}`}
              aria-pressed={line.color === c}
              className={`h-11 w-11 rounded-full ${line.color === c ? 'ring-4 ring-slate-800 ring-offset-2' : ''}`}
              style={{ backgroundColor: c }}
              onClick={() => dispatch({ type: 'updateCustomLine', lineId: line.lineId, patch: { color: c } })}
            />
          ))}
        </div>
        <div className="flex items-center gap-2">
          <span className="shrink-0 whitespace-nowrap font-bold">答える人</span>
          {(['child', 'adult'] as const).map((s) => (
            <button
              key={s}
              type="button"
              data-testid={`custom-solver-${line.lineId}-${s}`}
              aria-pressed={line.solver === s}
              className={`${smallButton} ${line.solver === s ? 'bg-sky-600 text-white' : 'bg-slate-100'}`}
              onClick={() => dispatch({ type: 'updateCustomLine', lineId: line.lineId, patch: { solver: s } })}
            >
              {s === 'child' ? '子ども' : '大人'}
            </button>
          ))}
        </div>
      </div>

      {stationCount > 0 && (
        <div className="flex flex-col gap-2">
          <span className="font-bold">駅の名前</span>
          <div className="flex flex-wrap gap-3">
            {Array.from({ length: stationCount }, (_, i) => (
              <label key={i} className="flex items-center gap-2">
                <span className="shrink-0 whitespace-nowrap text-sm text-slate-500">{i + 1}駅目</span>
                <input
                  data-testid={`custom-station-name-${line.lineId}-${i + 1}`}
                  className={`${input} w-40`}
                  value={line.stationNames[i] ?? ''}
                  maxLength={12}
                  placeholder={`えき ${i + 1}`}
                  onChange={(e) => dispatch({ type: 'nameCustomStation', lineId: line.lineId, n: i + 1, name: e.target.value })}
                />
              </label>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-2">
        <span className="font-bold">問題（{questions.length} 問。{STATION_SIZE} 問で 1 駅）</span>
        <ol className="flex flex-col divide-y divide-slate-200 rounded-lg border border-slate-200">
          {questions.map((q, i) => (
            <li key={q.id} className="flex flex-col gap-2 p-3">
              {editing === q.id ? (
                <EditForm question={q} onDone={() => setEditing(null)} />
              ) : (
                <div className="flex items-center gap-3">
                  <span className="w-16 shrink-0 text-sm text-slate-500">{i < stationCount * STATION_SIZE ? `${Math.floor(i / STATION_SIZE) + 1}駅目` : '駅の前'}</span>
                  <span className="flex-1">{q.text}</span>
                  <span className="text-slate-600">答え：{q.answer}</span>
                  <button type="button" data-testid={`custom-q-edit-${q.id}`} className={`${smallButton} bg-slate-100`} onClick={() => setEditing(q.id)}>
                    直す
                  </button>
                  <button
                    type="button"
                    data-testid={`custom-q-delete-${q.id}`}
                    className={`${smallButton} bg-red-50 text-red-700`}
                    onClick={() =>
                      onConfirm({
                        message: `「${q.text}」を 消しますか？\n消すと 後ろの問題が前に つめられます。5 問に足りない 最後の駅は なくなります。`,
                        onYes: () => dispatch({ type: 'deleteCustomQuestion', id: q.id }),
                      })
                    }
                  >
                    消す
                  </button>
                </div>
              )}
            </li>
          ))}
        </ol>
      </div>

      <button
        type="button"
        data-testid={`custom-line-delete-${line.lineId}`}
        className={`${smallButton} self-start bg-red-600 text-white`}
        onClick={() =>
          onConfirm({
            message: `「${line.name}」を 消しますか？\n問題 ${questions.length} 問・★・記録も いっしょに 消えます。元に もどせません。`,
            onYes: () => dispatch({ type: 'deleteCustomLine', lineId: line.lineId }),
          })
        }
      >
        この路線を 消す
      </button>
    </div>
  )
}

function EditForm({ question, onDone }: { question: CustomQuestion; onDone: () => void }) {
  const { dispatch } = useApp()
  const [draft, setDraft] = useState<Draft>(() => {
    const d = questionToDraft(question)
    return d.kind === 'choice' ? { ...d, wrongs: [...d.wrongs, '', '', ''].slice(0, Math.max(3, d.wrongs.length)) } : d
  })
  const [speak, setSpeak] = useState(question.speakText ?? '')
  const problems = validateDraft(draft)

  const save = () => {
    if (problems.length > 0) return
    const { lineId, createdAt, id } = question
    const q = draftToQuestion(draft, id, lineId, createdAt)
    const speakText = speak.trim()
    dispatch({ type: 'updateCustomQuestion', question: speakText ? { ...q, speakText } : q })
    onDone()
  }

  return (
    <div className="flex flex-col gap-2">
      <label className="flex flex-col gap-1">
        <span className="text-sm font-bold">問題文</span>
        <textarea data-testid="edit-text" className={`${input} min-h-20 py-2`} value={draft.text} onChange={(e) => setDraft({ ...draft, text: e.target.value })} />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-bold">答え</span>
        <input data-testid="edit-answer" className={input} value={draft.answer} inputMode={draft.kind === 'number' ? 'numeric' : undefined} onChange={(e) => setDraft({ ...draft, answer: e.target.value })} />
      </label>
      {draft.kind === 'choice' &&
        draft.wrongs.map((w, i) => (
          <label key={i} className="flex flex-col gap-1">
            <span className="text-sm font-bold">まちがい {i + 1}</span>
            <input
              data-testid={`edit-wrong-${i}`}
              className={input}
              value={w}
              onChange={(e) => {
                if (draft.kind !== 'choice') return
                setDraft({ ...draft, wrongs: draft.wrongs.map((x, j) => (j === i ? e.target.value : x)) })
              }}
            />
          </label>
        ))}
      <label className="flex flex-col gap-1">
        <span className="text-sm font-bold">説明（なくても よい）</span>
        <input data-testid="edit-explanation" className={input} value={draft.explanation} onChange={(e) => setDraft({ ...draft, explanation: e.target.value })} />
      </label>
      <label className="flex flex-col gap-1">
        <span className="text-sm font-bold">読み上げ文（なくても よい。漢字の 読みを ひらがなで 書くと 正しく 読みます）</span>
        <input data-testid="edit-speak" className={input} value={speak} onChange={(e) => setSpeak(e.target.value)} />
      </label>
      {problems.length > 0 && (
        <ul className="text-sm text-red-600">
          {problems.map((p) => (
            <li key={p}>{PROBLEM_TEXT[p]}</li>
          ))}
        </ul>
      )}
      <div className="flex gap-3">
        <button type="button" data-testid="edit-save" disabled={problems.length > 0} className={`${smallButton} bg-sky-600 text-white disabled:opacity-40`} onClick={save}>
          保存
        </button>
        <button type="button" data-testid="edit-cancel" className={`${smallButton} bg-slate-100`} onClick={onDone}>
          やめる
        </button>
      </div>
    </div>
  )
}

import { useState, type ChangeEvent } from 'react'
import { backupFileName, exportSave, importSave } from '../../domain/backup'
import { allLines } from '../../domain/customLines'
import { totalStars } from '../../domain/stars'
import type { SaveData } from '../../domain/types'
import { useApp } from '../../state/AppState'
import { deliverFile } from './deliverFile'

const button = 'min-h-11 rounded-lg px-4 font-bold'
const card = 'flex flex-col gap-3 rounded-xl bg-white p-4 shadow'

/** 共有シートで 渡す。使えない・失敗したときは ダウンロード */
async function saveBackup(save: SaveData) {
  const file = new File([exportSave(save)], backupFileName(new Date()), { type: 'application/json' })
  await deliverFile(file, navigator, download)
}

function download(file: File) {
  const url = URL.createObjectURL(file)
  const a = document.createElement('a')
  a.href = url
  a.download = file.name
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** 設定：出題数・読み上げ・音、バックアップ、進捗リセット、地図の出典 */
export function SettingsTab() {
  const { state, dispatch } = useApp()
  const settings = state.save.settings
  const [pending, setPending] = useState<SaveData | null>(null)
  const [importError, setImportError] = useState(false)
  const [resetStep, setResetStep] = useState<0 | 1 | 2>(0)
  const [resetDone, setResetDone] = useState(false)

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    const save = importSave(await f.text())
    setImportError(save === null)
    setPending(save)
  }

  return (
    <div className="flex flex-col gap-6">
      <h2 className="text-2xl font-bold">設定</h2>

      <div className={card}>
        <h3 className="text-xl font-bold">1 駅の 問題の数</h3>
        <div className="flex gap-3">
          {([3, 5, 7] as const).map((n) => (
            <button
              key={n}
              type="button"
              data-testid={`qps-${n}`}
              aria-pressed={settings.questionsPerStation === n}
              className={`${button} w-20 text-lg ${settings.questionsPerStation === n ? 'bg-sky-600 text-white' : 'bg-slate-100'}`}
              onClick={() => dispatch({ type: 'setSettings', settings: { questionsPerStation: n } })}
            >
              {n} 問
            </button>
          ))}
        </div>
        <label className="flex min-h-11 items-center gap-3 text-lg">
          <input
            type="checkbox"
            data-testid="setting-autospeak"
            className="h-6 w-6"
            checked={settings.autoSpeak}
            onChange={(e) => dispatch({ type: 'setSettings', settings: { autoSpeak: e.target.checked } })}
          />
          問題を 自動で 読み上げる
        </label>
        <label className="flex min-h-11 items-center gap-3 text-lg">
          <input
            type="checkbox"
            data-testid="setting-sound"
            className="h-6 w-6"
            checked={settings.sound}
            onChange={(e) => dispatch({ type: 'setSettings', settings: { sound: e.target.checked } })}
          />
          効果音を 鳴らす
        </label>
      </div>

      <div className={card}>
        <h3 className="text-xl font-bold">バックアップ</h3>
        <p className="text-slate-600">★・記録・特別路線・設定を 1 つの ファイルに 書き出します。機種変更や もしもの時に 読み込んで 戻せます。</p>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" data-testid="export-button" className={`${button} bg-sky-600 text-white`} onClick={() => void saveBackup(state.save)}>
            書き出す
          </button>
          <label className={`${button} flex cursor-pointer items-center bg-slate-100`}>
            読み込む
            <input type="file" accept="application/json,.json" data-testid="import-input" className="sr-only" onChange={(e) => void onFile(e)} />
          </label>
        </div>
        {importError && (
          <p data-testid="import-error" className="font-bold text-red-600">
            このファイルは 読めません（まなびれっしゃの バックアップでは ないか、こわれています）。データは 変わっていません。
          </p>
        )}
        {pending && (
          <div className="flex flex-col gap-3 rounded-lg border-2 border-orange-400 p-3">
            <p>
              今の データを この ファイルの 中身（★ {totalStars(pending, allLines(pending))} こ、特別路線 {pending.customLines.length} 本）に 置きかえます。今の データは 消えます。よろしいですか？
            </p>
            <div className="flex gap-3">
              <button type="button" data-testid="import-cancel" className={`${button} bg-slate-200`} onClick={() => setPending(null)}>
                やめる
              </button>
              <button type="button" data-testid="import-confirm" className={`${button} bg-orange-500 text-white`} onClick={() => dispatch({ type: 'replaceSave', save: pending })}>
                置きかえる
              </button>
            </div>
          </div>
        )}
      </div>

      <div className={card}>
        <h3 className="text-xl font-bold">進み具合の リセット</h3>
        <p className="text-slate-600">★・記録・正答率・駅の開放・選んだ電車を 最初に 戻します。特別路線・出さない問題・設定は 残ります。</p>
        {resetStep === 0 && (
          <button
            type="button"
            data-testid="reset-button"
            className={`${button} self-start bg-red-50 text-red-700`}
            onClick={() => {
              setResetDone(false)
              setResetStep(1)
            }}
          >
            リセットする
          </button>
        )}
        {resetStep > 0 && (
          <div className="flex flex-col gap-3 rounded-lg border-2 border-red-400 p-3">
            <p className="font-bold">{resetStep === 1 ? '★と 記録を すべて 消します。よろしいですか？' : '本当に 消しますか？ 元に 戻せません（バックアップが あれば 読み込みで 戻せます）。'}</p>
            <div className="flex gap-3">
              <button type="button" data-testid="reset-cancel" className={`${button} bg-slate-200`} onClick={() => setResetStep(0)}>
                やめる
              </button>
              {resetStep === 1 ? (
                <button type="button" data-testid="reset-confirm-1" className={`${button} bg-red-600 text-white`} onClick={() => setResetStep(2)}>
                  はい
                </button>
              ) : (
                <button
                  type="button"
                  data-testid="reset-confirm-2"
                  className={`${button} bg-red-600 text-white`}
                  onClick={() => {
                    dispatch({ type: 'resetProgress' })
                    setResetStep(0)
                    setResetDone(true)
                  }}
                >
                  本当に 消す
                </button>
              )}
            </div>
          </div>
        )}
        {resetDone && <p className="font-bold text-green-700">リセットしました。</p>}
      </div>

      <div className={card}>
        <h3 className="text-xl font-bold">地図の 出典</h3>
        <p className="text-sm text-slate-600">
          日本地図は 国土地理院「地球地図日本」（2016年）と jpn-atlas（BSD-3-Clause）を 加工して 作っています。都道府県の 形を 簡略化し、沖縄本島を 拡大して 移動、遠い 島の 一部を 省いています。
        </p>
      </div>
    </div>
  )
}

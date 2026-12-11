import { useState, type ComponentType } from 'react'
import { useApp } from '../state/AppState'
import { CustomTab } from './parent/CustomTab'
import { QuestionsTab } from './parent/QuestionsTab'
import { SettingsTab } from './parent/SettingsTab'
import { StatusTab } from './parent/StatusTab'
import { UnlockTab } from './parent/UnlockTab'
import { WeakTab } from './parent/WeakTab'

const TABS: { id: string; label: string; Body: ComponentType }[] = [
  { id: 'status', label: '学習状況', Body: StatusTab },
  { id: 'weak', label: 'にがて', Body: WeakTab },
  { id: 'questions', label: '問題', Body: QuestionsTab },
  { id: 'unlock', label: '駅の開放', Body: UnlockTab },
  { id: 'custom', label: '特別路線', Body: CustomTab },
  { id: 'settings', label: '設定', Body: SettingsTab },
]

/** 保護者画面：左のタブで 中身を切りかえる */
export function ParentScreen() {
  const { dispatch } = useApp()
  const [tab, setTab] = useState(TABS[0].id)
  const Body = TABS.find((t) => t.id === tab)!.Body

  return (
    <main data-testid="parent-screen" className="flex h-dvh bg-slate-100 text-base">
      <nav className="flex w-44 shrink-0 flex-col gap-2 border-r border-slate-300 bg-white p-3">
        <p className="px-2 py-1 text-sm font-bold text-slate-500">保護者画面</p>
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            data-testid={`tab-${t.id}`}
            aria-current={tab === t.id ? 'page' : undefined}
            className={`min-h-12 rounded-lg px-3 text-left text-lg font-bold ${tab === t.id ? 'bg-sky-600 text-white' : 'text-slate-700 hover:bg-slate-100'}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
        <button
          type="button"
          data-testid="parent-home"
          className="mt-auto min-h-12 rounded-lg bg-slate-200 px-3 text-lg font-bold"
          onClick={() => dispatch({ type: 'goHome' })}
        >
          ホームへ
        </button>
      </nav>
      <section className="flex-1 overflow-y-auto p-6">
        <Body />
      </section>
    </main>
  )
}

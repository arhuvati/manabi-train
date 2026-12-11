import { createContext, useContext, useEffect, useReducer, type Dispatch, type ReactNode } from 'react'
import { loadSave, writeSave, type KeyValueStorage } from '../domain/save'
import { initialState, reducer, type Action, type AppState } from './reducer'

/** localStorage が使えない環境でも落ちないよう、使えなければ何もしない保存先にする */
function getStorage(): KeyValueStorage {
  try {
    const ls = window.localStorage
    ls.getItem('manabi.probe')
    return ls
  } catch {
    return { getItem: () => null, setItem: () => {}, removeItem: () => {} }
  }
}

const storage = getStorage()

type Ctx = { state: AppState; dispatch: Dispatch<Action> }
const AppContext = createContext<Ctx | null>(null)

export function AppProvider(props: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => initialState(loadSave(storage)))
  useEffect(() => {
    writeSave(storage, state.save)
  }, [state.save])
  return <AppContext.Provider value={{ state, dispatch }}>{props.children}</AppContext.Provider>
}

export function useApp(): Ctx {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp は AppProvider の中で使う')
  return ctx
}

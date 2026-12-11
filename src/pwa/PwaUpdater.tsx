import { useEffect, useRef, useState } from 'react'
import { registerSW } from 'virtual:pwa-register'
import { useApp } from '../state/AppState'
import { shouldApplyUpdate } from './update'

type UpdateSW = (reloadPage?: boolean) => Promise<void>

/** Service Worker を登録し、新しい版は ホームに いるときに 当てる。何も描かない */
export function PwaUpdater() {
  const { state } = useApp()
  const [needRefresh, setNeedRefresh] = useState(false)
  const updateSW = useRef<UpdateSW | null>(null)
  const registration = useRef<ServiceWorkerRegistration | undefined>(undefined)

  useEffect(() => {
    if (updateSW.current || !('serviceWorker' in navigator)) return
    updateSW.current = registerSW({
      onNeedRefresh: () => setNeedRefresh(true),
      onRegisteredSW: (_url, r) => {
        registration.current = r
      },
    })
  }, [])

  // ホーム画面から 開きなおしたとき（前に出たとき）に 新しい版を 探す
  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === 'visible') registration.current?.update().catch(() => {})
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [])

  useEffect(() => {
    if (shouldApplyUpdate(needRefresh, state.screen.name)) void updateSW.current?.(true)
  }, [needRefresh, state.screen.name])

  return null
}

import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { useT } from '../i18n/useT'

/**
 * Tells the learner when a new version is ready; reloading is their choice. Hidden during a
 * quiz so it never covers the quit button or hearts. "Offline ready" hides itself.
 */
export function UpdateToast() {
  const { t } = useT()
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [offlineReady, setOfflineReady],
    updateServiceWorker,
  } = useRegisterSW()
  const inQuiz = useLocation().pathname.startsWith('/play')
  useEffect(() => {
    if (!offlineReady) return
    const id = setTimeout(() => setOfflineReady(false), 4000)
    return () => clearTimeout(id)
  }, [offlineReady, setOfflineReady])
  if (inQuiz || (!needRefresh && !offlineReady)) return null
  return (
    <div role="status" className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-md items-center gap-3 rounded-2xl bg-ink px-4 py-3 text-bg shadow-lg">
      <span className="flex-1 text-sm">{needRefresh ? t('newVersion') : t('offlineReady')}</span>
      {needRefresh && (
        <button type="button" onClick={() => updateServiceWorker(true)} className="min-h-11 rounded-xl bg-brand px-4 text-sm font-bold text-white">
          {t('reload')}
        </button>
      )}
      <button type="button" onClick={() => { setNeedRefresh(false); setOfflineReady(false) }} className="min-h-11 px-2 text-sm underline">
        {t('dismiss')}
      </button>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { useRegisterSW } from 'virtual:pwa-register/react'

export function PwaStatus() {
  const [hasOpenDialog, setHasOpenDialog] = useState(false)
  const {
    offlineReady: [offlineReady, setOfflineReady],
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW()

  useEffect(() => {
    const syncOpenDialog = () => {
      setHasOpenDialog(Boolean(document.querySelector('dialog[open]')))
    }

    syncOpenDialog()
    const observer = new MutationObserver(syncOpenDialog)
    observer.observe(document.body, {
      attributes: true,
      childList: true,
      subtree: true,
      attributeFilter: ['open'],
    })

    return () => observer.disconnect()
  }, [])

  if (!offlineReady && !needRefresh) return null

  return (
    <aside className="pwa-notice" aria-live="polite">
      <p>
        {needRefresh
          ? hasOpenDialog
            ? 'Uma nova versão está disponível. Feche ou conclua a janela aberta antes de atualizar.'
            : 'Uma nova versão da Agenda Kambam está disponível.'
          : 'Agenda Kambam pronta para uso offline.'}
      </p>
      <div className="pwa-notice-actions">
        {needRefresh && (
          <button
            className="pwa-update-button"
            type="button"
            disabled={hasOpenDialog}
            onClick={() => void updateServiceWorker(true)}
          >
            Atualizar
          </button>
        )}
        <button
          className="pwa-dismiss-button"
          type="button"
          aria-label="Fechar aviso"
          onClick={() => {
            setOfflineReady(false)
            setNeedRefresh(false)
          }}
        >
          Depois
        </button>
      </div>
    </aside>
  )
}

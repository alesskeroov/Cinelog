import { RefreshCw, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useRegisterSW } from 'virtual:pwa-register/react'
import { Button } from '@/components/ui/button'

const CHECK_EVERY_MS = 60 * 60 * 1000

/**
 * Service Worker-i qeydiyyatdan keçirir. Yeni versiya yüklənəndə səhifəni özü yeniləmir
 * (chat-da yazılan mətn itməsin) — aşağıda "Yenilə" düyməsi çıxır.
 * Tətbiq uzun müddət açıq qalırsa, saatda bir dəfə yeni versiya yoxlanılır.
 */
export function UpdatePrompt() {
  const { t } = useTranslation()
  const { needRefresh: [needRefresh, setNeedRefresh], updateServiceWorker } = useRegisterSW({
    onRegisteredSW(_url, registration) {
      if (registration) setInterval(() => { void registration.update() }, CHECK_EVERY_MS)
    },
  })

  if (!needRefresh) return null

  return (
    <div role="status"
      className="fixed inset-x-4 bottom-20 z-[100] flex items-center gap-3 rounded-lg border bg-card p-3 text-sm text-card-foreground shadow-lg shadow-black/30 sm:right-auto sm:bottom-6 sm:left-6 sm:max-w-sm">
      <RefreshCw className="size-4 shrink-0 text-brand" aria-hidden />
      <span className="flex-1">{t('pwa.updateReady')}</span>
      <Button size="sm" onClick={() => void updateServiceWorker(true)}>{t('pwa.reload')}</Button>
      <Button size="icon-sm" variant="ghost" aria-label={t('pwa.dismiss')} onClick={() => setNeedRefresh(false)}>
        <X aria-hidden />
      </Button>
    </div>
  )
}

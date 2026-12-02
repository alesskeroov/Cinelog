import { Bell } from 'lucide-react'
import { useState, type MouseEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { Popover } from 'radix-ui'
import { useNotifications } from '@/api/notifications'
import { errorMessage } from '@/api/problem'
import { NotificationRow, useMarkReadOnce } from '@/pages/NotificationsPage'
import { cn } from '@/lib/utils'

/** Pəncərədə göstərilən ən çox bildiriş sayı; qalanı "Hamısına bax" ilə səhifədə. */
const PREVIEW_COUNT = 6

/**
 * Başlıqdakı zəng: basanda səhifəyə keçmir, altında kiçik bildiriş pəncərəsi açılır.
 * Pəncərə açılanda siyahı təzələnir və hamısı oxunmuş olur (səhifədəki kimi).
 */
export function NotificationsBell({ count, className }: { count: number; className?: string }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const label = t('nav.notifications')

  return (
    <Popover.Root open={open} onOpenChange={setOpen}>
      <Popover.Trigger aria-label={count > 0 ? `${label} ${count}` : label} title={label}
        className={cn(className, open ? 'bg-card text-foreground' : 'text-muted-foreground hover:text-foreground')}>
        <Bell className="size-5" />
        {count > 0 && (
          <span className="absolute top-0.5 right-0 rounded-full bg-brand px-1 text-[10px] leading-4 font-semibold text-brand-foreground">{count}</span>
        )}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content align="end" sideOffset={10} aria-label={label}
          className="z-50 w-96 overflow-hidden rounded-xl border border-border bg-popover text-popover-foreground shadow-xl outline-none data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95">
          {/* Daxildəki keçidlərdən birinə basanda pəncərə bağlansın */}
          <div onClick={(e: MouseEvent) => { if ((e.target as HTMLElement).closest('a')) setOpen(false) }}>
            <Panel />
          </div>
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  )
}

/** Yalnız pəncərə açıq olanda qoşulur — sorğu və "oxunmuş et" o vaxt işləyir. */
function Panel() {
  const { t } = useTranslation()
  const list = useNotifications()
  useMarkReadOnce(list.isSuccess && !list.isFetching)
  const items = (list.data?.pages[0]?.items ?? []).slice(0, PREVIEW_COUNT)

  return (
    <>
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <p className="text-sm font-semibold">{t('notifications.title')}</p>
        <Link to="/notifications" className="text-xs font-medium text-brand hover:underline">{t('notifications.seeAll')}</Link>
      </div>
      <div className="max-h-[26rem] overflow-y-auto">
        {list.isPending && <p className="px-4 py-6 text-center text-sm text-muted-foreground">{t('common.loading')}</p>}
        {list.isError && <p role="alert" className="px-4 py-6 text-sm text-destructive">{errorMessage(list.error, t)}</p>}
        {list.isSuccess && items.length === 0 && (
          <div className="flex flex-col items-center gap-2 px-4 py-10 text-center text-sm text-muted-foreground">
            <Bell className="size-6 opacity-50" aria-hidden />
            {t('notifications.empty')}
          </div>
        )}
        {items.length > 0 && (
          <ul className="flex flex-col divide-y divide-border">
            {items.map(n => <NotificationRow key={n.id} item={n} />)}
          </ul>
        )}
      </div>
    </>
  )
}

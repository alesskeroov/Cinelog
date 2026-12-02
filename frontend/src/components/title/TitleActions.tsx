import { Check, Eye, LogIn, NotebookPen, Share2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useCreateLog, useUpdateLog } from '@/api/logs'
import type { MyLogDto } from '@/api/types'
import { StarRating } from '@/components/StarRating'
import { cn } from '@/lib/utils'

type Props = {
  titleId: string
  /** null = qonaq (daxil olmayıb) */
  logs: MyLogDto[] | null
  /** Tam qeyd dialoqu: mövcud qeydi (varsa) redaktə və ya yeni qeyd */
  onOpenLog: (existing?: MyLogDto) => void
}

const row = 'flex min-h-11 w-full items-center justify-center px-4 text-sm transition-colors hover:bg-accent'

/**
 * Letterboxd üslubunda əməliyyat paneli: izlədim / rəy / paylaş, sürətli qiymət, yenidən qeyd.
 * Sürətli qiymət ən son qeydi yeniləyir; qeyd yoxdursa, yalnız qiymətli yeni qeyd yaradır.
 */
export function TitleActions({ titleId, logs, onOpenLog }: Props) {
  const { t } = useTranslation()
  const create = useCreateLog()
  const update = useUpdateLog()
  const [copied, setCopied] = useState(false)

  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch { /* brauzer icazə verməyib — səssizcə keçirik */ }
  }

  if (logs === null) {
    return (
      <Panel>
        <Link to={`/login?next=${encodeURIComponent(`/titles/${titleId}`)}`} className={cn(row, 'gap-2 py-3')}>
          <LogIn className="size-4" />{t('title.actions.signIn')}
        </Link>
        <button type="button" onClick={share} className={cn(row, 'gap-2')}>
          {copied ? <Check className="size-4" /> : <Share2 className="size-4" />}
          {t(copied ? 'title.actions.copied' : 'title.actions.share')}
        </button>
      </Panel>
    )
  }

  const latest = [...logs].sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]
  const watched = logs.length > 0
  const reviewed = logs.some(l => l.review)
  const rating = latest?.rating ?? null
  const pending = create.isPending || update.isPending

  const markWatched = () =>
    create.mutate({ titleId, watchedOn: null, rating: null, review: null, containsSpoilers: false, isRewatch: false })

  const rate = (value: number | null) => {
    if (latest) {
      const { watchedOn, review, containsSpoilers, isRewatch } = latest
      update.mutate({ id: latest.id, body: { watchedOn, rating: value, review, containsSpoilers, isRewatch } })
    } else if (value !== null) {
      create.mutate({ titleId, watchedOn: null, rating: value, review: null, containsSpoilers: false, isRewatch: false })
    }
  }

  return (
    <Panel>
      <div className="grid grid-cols-3 py-2">
        <IconAction active={watched} disabled={watched || pending} onClick={markWatched}
          label={t(watched ? 'title.actions.watched' : 'title.actions.watch')}
          icon={<Eye className={cn('size-7', watched && 'fill-brand/20')} />} />
        <IconAction active={reviewed} disabled={pending} onClick={() => onOpenLog(latest)}
          label={t(reviewed ? 'title.actions.reviewed' : 'title.actions.review')}
          icon={<NotebookPen className="size-7" />} />
        <IconAction active={copied} onClick={share}
          label={t(copied ? 'title.actions.copied' : 'title.actions.share')}
          icon={copied ? <Check className="size-7" /> : <Share2 className="size-7" />} />
      </div>

      <div className="flex flex-col items-center gap-1 py-3">
        <span className="text-xs text-muted-foreground">{t(rating === null ? 'title.actions.rate' : 'title.actions.rated')}</span>
        <StarRating value={rating} onChange={rate} disabled={pending} size="lg" label={t('title.actions.rated')} />
      </div>

      <button type="button" onClick={() => onOpenLog()} className={row}>
        {t(watched ? 'title.actions.logAgain' : 'title.actions.logFirst')}
      </button>
    </Panel>
  )
}

function Panel({ children }: { children: ReactNode }) {
  return (
    <div className="flex flex-col divide-y divide-border overflow-hidden rounded-md bg-card ring-1 ring-border">
      {children}
    </div>
  )
}

function IconAction({ icon, label, active, disabled, onClick }: {
  icon: ReactNode; label: string; active: boolean; disabled?: boolean; onClick: () => void
}) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-pressed={active}
      className={cn('flex flex-col items-center gap-1 rounded-md py-2 text-xs transition-colors disabled:cursor-default',
        active ? 'text-brand' : 'text-muted-foreground hover:text-foreground')}>
      {icon}
      <span className="font-medium">{label}</span>
    </button>
  )
}

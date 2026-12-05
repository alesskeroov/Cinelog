import { Check, Heart, LogIn, Share2 } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useTitleLikeStatus, useToggleLike } from '@/api/likes'
import { useCreateLog, useDeleteLog, useUpdateLog } from '@/api/logs'
import type { MyLogDto } from '@/api/types'
import { useToggleWatchlist, useWatchlistStatus } from '@/api/watchlist'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { AddToListDialog } from '@/components/lists/AddToListDialog'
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
 * Letterboxd üslubunda əməliyyat paneli: izlədim / bəyən / izləyəcəyəm, sürətli qiymət,
 * "rəyini dəyiş…" (rəy varsa), "rəy yaz və ya qeyd et…", siyahılar, paylaş.
 * Sürətli qiymət ən son qeydi yeniləyir; qeyd yoxdursa, yalnız qiymətli yeni qeyd yaradır.
 * "İzlədim"i geri almaq qeydləri silir; qiymət/rəy/tarix varsa, əvvəl təsdiq soruşulur.
 */
export function TitleActions({ titleId, logs, onOpenLog }: Props) {
  const { t } = useTranslation()
  const create = useCreateLog()
  const update = useUpdateLog()
  const remove = useDeleteLog()
  const [copied, setCopied] = useState(false)
  const [listsOpen, setListsOpen] = useState(false)
  const [confirmUnwatch, setConfirmUnwatch] = useState(false)
  // Qonaq üçün sorğu getmir (logs === null)
  const watchlistStatus = useWatchlistStatus(titleId, logs !== null)
  const toggleWatchlist = useToggleWatchlist(titleId)
  const inWatchlist = watchlistStatus.data?.inWatchlist ?? false
  const likeStatus = useTitleLikeStatus(titleId, logs !== null)
  const toggleLike = useToggleLike('titles', titleId)
  const liked = toggleLike.isPending ? toggleLike.variables : likeStatus.data?.liked ?? false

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
  const rating = latest?.rating ?? null
  const pending = create.isPending || update.isPending || remove.isPending
  // Ən son rəyli qeyd — "Rəyini dəyiş…" onu açır
  const reviewedLog = [...logs].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).find(l => l.review)
  // Məlumatı olan qeydlər silinməzdən əvvəl təsdiq soruşulur
  const hasData = logs.some(l => l.rating !== null || l.review || l.watchedOn)

  const removeAll = () => logs.forEach(l => remove.mutate(l.id))
  const toggleWatched = () => {
    if (!watched) create.mutate({ titleId, watchedOn: null, rating: null, review: null, containsSpoilers: false, isRewatch: false })
    else if (hasData) setConfirmUnwatch(true)
    else removeAll()
  }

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
        <IconAction active={watched} disabled={pending} onClick={toggleWatched} activeClassName="text-[#00e054]"
          label={t(watched ? 'title.actions.watched' : 'title.actions.watch')}
          hint={watched ? t('title.actions.unwatch') : undefined}
          icon={<EyeIcon />} />
        <IconAction active={liked} disabled={toggleLike.isPending || !likeStatus.isSuccess}
          onClick={() => toggleLike.mutate(!liked)} activeClassName="text-like"
          label={t(liked ? 'title.actions.liked' : 'title.actions.like')}
          icon={<Heart className="size-9 fill-current stroke-none" />} />
        <IconAction active={inWatchlist} disabled={toggleWatchlist.isPending || !watchlistStatus.isSuccess}
          onClick={() => toggleWatchlist.mutate(!inWatchlist)} activeClassName="text-[#40bcf4]"
          label={t('title.actions.watchlistAdd')} hint={t(inWatchlist ? 'title.actions.watchlistRemove' : 'title.actions.watchlistAdd')}
          icon={<WatchlistIcon inWatchlist={inWatchlist} />} />
      </div>

      <div className="flex flex-col items-center gap-1 py-3">
        <span className="text-xs text-muted-foreground">{t(rating === null ? 'title.actions.rate' : 'title.actions.rated')}</span>
        <StarRating value={rating} onChange={rate} disabled={pending} size="lg" label={t('title.actions.rated')} />
      </div>

      {reviewedLog && (
        <button type="button" onClick={() => onOpenLog(reviewedLog)} className={row}>{t('title.actions.editReview')}</button>
      )}

      <button type="button" onClick={() => onOpenLog()} className={row}>{t('title.actions.reviewOrLog')}</button>

      <button type="button" onClick={() => setListsOpen(true)} className={row}>{t('title.actions.addToLists')}</button>
      <AddToListDialog titleId={titleId} open={listsOpen} onOpenChange={setListsOpen} />
      <ConfirmDialog open={confirmUnwatch} onOpenChange={setConfirmUnwatch}
        title={t('title.actions.unwatchTitle')} description={t('title.actions.unwatchText')}
        confirmLabel={t('log.delete')} onConfirm={removeAll} />

      <button type="button" onClick={share} className={cn(row, 'gap-2')}>
        {copied && <Check className="size-4" />}
        {t(copied ? 'title.actions.copied' : 'title.actions.share')}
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

/** Dolu göz: badam forması `currentColor`, bəbək kartın fonu rəngində. */
function EyeIcon() {
  return (
    <svg viewBox="0 0 36 24" className="h-7 w-10" aria-hidden="true">
      <path d="M18 1C9.5 1 3.2 6.6 1 12c2.2 5.4 8.5 11 17 11s14.8-5.6 17-11C32.8 6.6 26.5 1 18 1Z" fill="currentColor" />
      <circle cx="18" cy="12" r="6.5" className="fill-card" />
      <circle cx="18" cy="12" r="3" fill="currentColor" />
    </svg>
  )
}

/** Dolu dairəvi saat; küncdə nişan: siyahıdadırsa "−" (çıxar), deyilsə "+" (əlavə et). */
function WatchlistIcon({ inWatchlist }: { inWatchlist: boolean }) {
  return (
    <svg viewBox="0 0 40 36" className="h-9 w-10" aria-hidden="true">
      <circle cx="18" cy="17" r="15" fill="currentColor" />
      <path d="M18 8.5V17l6 3.5" className="stroke-card" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <circle cx="31" cy="27" r="7.5" className="fill-muted-foreground stroke-card" strokeWidth="2" />
      <path d={inWatchlist ? 'M27.5 27h7' : 'M27.5 27h7M31 23.5v7'} className="stroke-card" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  )
}

/** Yazı həmişə bir sətirdə qalır (sözün sonu aşağı düşmür) və qısa saxlanılır. Tam məna `hint`-dədir. */
function IconAction({ icon, label, hint, active, activeClassName = 'text-brand', disabled, onClick }: {
  icon: ReactNode; label: string; hint?: string; active: boolean; activeClassName?: string; disabled?: boolean; onClick: () => void
}) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-pressed={active} title={hint ?? label}
      className={cn('flex min-w-0 flex-col items-center gap-1 rounded-md py-2 text-center text-xs leading-tight transition-colors disabled:cursor-default',
        active ? activeClassName : 'text-muted-foreground/50 hover:text-muted-foreground')}>
      <span className="flex h-9 items-center">{icon}</span>
      <span className="text-[11px] font-medium tracking-tight whitespace-nowrap text-muted-foreground">{label}</span>
    </button>
  )
}

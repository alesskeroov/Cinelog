import { ArrowLeft, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { ProfileMatchDto, SharedTitleDto } from '@/api/types'
import { useSharedTitles } from '@/api/users'
import { Poster } from '@/components/Poster'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'

const METER_BLOCKS = 10
/** Bundan az fərq "mübahisə" sayılmır — onda yalnız razılaşılan film göstərilir. */
const DEBATE_MIN_DIFF = 1
/** "Bütün ortaq filmlər" sətrində üst-üstə düşən plakatlar. */
const STACK_PREVIEW = 4

function matchTier(percent: number) {
  if (percent >= 90) return 'soulmates'
  if (percent >= 75) return 'kindred'
  if (percent >= 60) return 'commonGround'
  if (percent >= 40) return 'different'
  return 'opposites'
}

const diff = (s: SharedTitleDto) => Math.abs(s.myRating - s.theirRating)

/** Ən çox razılaşılan (fərq ən az, bərabərdirsə ikisinin də çox bəyəndiyi) və ən çox fərqlənən film. */
function pickHighlights(shared: SharedTitleDto[]) {
  if (shared.length === 0) return { agree: null, debate: null }
  const agree = [...shared].sort((a, b) => diff(a) - diff(b) || (b.myRating + b.theirRating) - (a.myRating + a.theirRating))[0]
  const debate = [...shared].sort((a, b) => diff(b) - diff(a))[0]
  return { agree, debate: debate !== agree && diff(debate) >= DEBATE_MIN_DIFF ? debate : null }
}

type VerdictProps = {
  match: ProfileMatchDto
  userName: string
  otherName: string
  /** Verilibsə "Bütün ortaq filmlər" bunu çağırır (məs. dialoq daxilində görünüş dəyişir); yoxsa öz dialoqunu açır. */
  onShowAll?: () => void
  className?: string
}

/**
 * Uyğunluq "verdikt" kimi: başlıq (Ruh əkizləri…), 10 blokluq ölçü, ən çox razılaşdığınız və
 * ən çox mübahisəli film, altda isə bütün ortaq filmlərin siyahısını açan sətir.
 */
export function TasteVerdict({ match, userName, otherName, onShowAll, className }: VerdictProps) {
  const { t } = useTranslation()
  const [listOpen, setListOpen] = useState(false)
  const { agree, debate } = pickHighlights(match.shared)
  const stack = match.shared.filter(s => s !== agree && s !== debate).slice(0, STACK_PREVIEW)
  const showAll = onShowAll ?? (() => setListOpen(true))

  return (
    <section className={cn('overflow-hidden rounded-2xl border border-border bg-card p-5', className)}>
      {match.percent !== null ? (
        <>
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <span className="inline-block rounded-full border border-brand/30 bg-brand/10 px-2.5 py-1 text-[10.5px] font-bold uppercase tracking-[.12em] text-brand">
                {t('profile.verdict')}
              </span>
              <h3 className="mt-2 text-xl font-semibold leading-tight">{t(`profile.tier.${matchTier(match.percent)}`)}</h3>
              <p className="mt-0.5 text-sm text-muted-foreground">{t('profile.sharedCount', { count: match.sharedCount })}</p>
            </div>
            <div className="text-right">
              <div className="animate-in fade-in zoom-in-90 text-[2.6rem] font-extrabold leading-none text-brand tabular-nums duration-500">
                {match.percent}%
              </div>
              <div className="mt-1 text-xs text-muted-foreground">{t('profile.matchLabel')}</div>
            </div>
          </div>
          <MatchMeter percent={match.percent} />
        </>
      ) : (
        <div>
          <p className="font-medium">{t('profile.fewShared', { count: match.sharedCount })}</p>
          <p className="mt-1 text-sm text-muted-foreground">{t('profile.fewSharedHint')}</p>
        </div>
      )}

      {agree && (
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-1">
          <HighlightCard item={agree} kind="agree" otherName={otherName} />
          {debate && <HighlightCard item={debate} kind="debate" otherName={otherName} />}
        </div>
      )}

      {match.sharedCount > 0 && (
        <button type="button" onClick={showAll}
          className="group mt-3 flex w-full items-center gap-3 rounded-xl border border-border bg-background/40 p-2.5 text-left transition-colors hover:border-muted-foreground/40">
          {stack.length > 0 && (
            <div className="flex shrink-0" aria-hidden>
              {stack.map((s, i) => (
                <div key={s.title.id} className="-ml-4 w-9 first:ml-0" style={{ zIndex: STACK_PREVIEW - i }}>
                  <Poster path={s.title.posterPath} name={s.title.name} className="rounded-[3px] ring-2 ring-card" />
                </div>
              ))}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="text-sm font-semibold leading-tight">{t('profile.allShared')}</div>
            <div className="mt-0.5 text-xs text-muted-foreground">{t('profile.sharedCount', { count: match.sharedCount })}</div>
          </div>
          <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
        </button>
      )}

      {!onShowAll && (
        <Dialog open={listOpen} onOpenChange={setListOpen}>
          <DialogContent className="flex max-h-[85dvh] flex-col gap-0 p-0 sm:max-w-md">
            <SharedFilmsPanel userName={userName} otherName={otherName} count={match.sharedCount} enabled={listOpen} />
          </DialogContent>
        </Dialog>
      )}
    </section>
  )
}

/** 10 blok: dolu, qismən dolu (faizin qalığı qədər), boş. */
function MatchMeter({ percent }: { percent: number }) {
  return (
    <div className="mt-4 flex gap-1" aria-hidden>
      {Array.from({ length: METER_BLOCKS }, (_, i) => {
        const fill = Math.min(1, Math.max(0, percent / 10 - i))
        return (
          <span key={i} className="h-2 flex-1 overflow-hidden rounded-[3px] bg-border">
            <span className="block h-full bg-brand" style={{ width: `${fill * 100}%` }} />
          </span>
        )
      })}
    </div>
  )
}

function HighlightCard({ item, kind, otherName }: { item: SharedTitleDto; kind: 'agree' | 'debate'; otherName: string }) {
  const { t } = useTranslation()
  return (
    <Link to={`/titles/${item.title.id}`}
      className="flex items-center gap-3 rounded-xl border border-border bg-background/40 p-2.5 transition-colors hover:border-muted-foreground/40">
      <div className="w-12 shrink-0">
        <Poster path={item.title.posterPath} name={item.title.name} className="rounded-[4px]" />
      </div>
      <div className="min-w-0">
        <div className={`text-[10.5px] font-bold uppercase tracking-[.12em] ${kind === 'agree' ? 'text-brand' : 'text-orange-400'}`}>
          {kind === 'agree' ? `✓ ${t('profile.mostInSync')}` : `⚡ ${t('profile.upForDebate')}`}
        </div>
        <div className="mt-1 line-clamp-2 text-sm font-semibold leading-tight">{item.title.name}</div>
        <div className="mt-1 text-xs text-muted-foreground">
          {t('profile.sharedRatings', { mine: item.myRating, name: otherName, theirs: item.theirRating })}
        </div>
      </div>
    </Link>
  )
}

type Sort = 'together' | 'agree' | 'debate'
const SORTS: Sort[] = ['together', 'agree', 'debate']
const sorters: Record<Sort, (a: SharedTitleDto, b: SharedTitleDto) => number> = {
  together: (a, b) => (b.myRating + b.theirRating) - (a.myRating + a.theirRating) || a.title.name.localeCompare(b.title.name),
  agree: (a, b) => diff(a) - diff(b) || (b.myRating + b.theirRating) - (a.myRating + a.theirRating),
  debate: (a, b) => diff(b) - diff(a) || a.title.name.localeCompare(b.title.name),
}

/**
 * Dialoq içi: iki nəfərin bütün ortaq filmləri bir siyahıda, hər sətirdə ikisinin də qiyməti.
 * Sıralama: birlikdə ən çox bəyənilən / ən çox razı / ən mübahisəli.
 */
export function SharedFilmsPanel({ userName, otherName, count, enabled = true, onBack }: {
  userName: string; otherName: string; count: number; enabled?: boolean; onBack?: () => void
}) {
  const { t } = useTranslation()
  const shared = useSharedTitles(userName, enabled)
  const [sort, setSort] = useState<Sort>('together')
  const items = [...(shared.data ?? [])].sort(sorters[sort])

  return (
    <>
      <div className="border-b border-border px-4 pt-4 pb-3 pr-12">
        <div className="flex items-center gap-2">
          {onBack && (
            <button type="button" onClick={onBack} aria-label={t('messages.back')}
              className="-ml-1.5 flex size-8 shrink-0 items-center justify-center rounded-full hover:bg-accent">
              <ArrowLeft className="size-4" />
            </button>
          )}
          <div className="min-w-0">
            <DialogTitle className="truncate text-base font-semibold">{t('profile.sharedWith', { name: otherName })}</DialogTitle>
            <DialogDescription className="text-xs">{t('profile.sharedCount', { count })}</DialogDescription>
          </div>
        </div>
        <div className="mt-3 flex gap-1.5 overflow-x-auto">
          {SORTS.map(s => (
            <button key={s} type="button" onClick={() => setSort(s)} aria-pressed={sort === s}
              className={cn('shrink-0 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors',
                sort === s ? 'border-brand/40 bg-brand/12 text-brand' : 'border-border text-muted-foreground hover:text-foreground')}>
              {t(`profile.sort${s[0].toUpperCase()}${s.slice(1)}`)}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-[1fr_3rem_3rem] items-center gap-2 px-4 pt-2 pb-1 text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">
        <span />
        <span className="text-center">{t('profile.you')}</span>
        <span className="truncate text-center" title={otherName}>{otherName}</span>
      </div>

      <ul className="min-h-0 flex-1 overflow-y-auto px-2 pb-2">
        {shared.isPending && Array.from({ length: Math.min(count, 6) }, (_, i) => (
          <li key={i} className="flex items-center gap-3 p-2">
            <div className="aspect-[2/3] w-10 animate-pulse rounded-[3px] bg-accent" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-accent" />
          </li>
        ))}
        {shared.isError && <li className="p-4 text-sm text-muted-foreground">{t('errors.unknown')}</li>}
        {items.map(s => {
          const d = diff(s)
          return (
            <li key={s.title.id}>
              <Link to={`/titles/${s.title.id}`}
                className="grid grid-cols-[1fr_3rem_3rem] items-center gap-2 rounded-lg p-2 transition-colors hover:bg-accent/60">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="w-10 shrink-0">
                    <Poster path={s.title.posterPath} name={s.title.name} className="rounded-[3px]" />
                  </div>
                  <div className="min-w-0">
                    <div className="line-clamp-2 text-sm font-medium leading-tight">{s.title.name}</div>
                    <div className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
                      {s.title.releaseYear && <span>{s.title.releaseYear}</span>}
                      {d === 0 && <span className="font-semibold text-brand">✓</span>}
                      {d >= 2 && <span className="font-semibold text-orange-400">⚡ {d}</span>}
                    </div>
                  </div>
                </div>
                <Score value={s.myRating} />
                <Score value={s.theirRating} />
              </Link>
            </li>
          )
        })}
      </ul>
    </>
  )
}

function Score({ value }: { value: number }) {
  return (
    <span className="text-center text-sm font-semibold tabular-nums">
      <span className="text-brand">★</span>{value}
    </span>
  )
}

import { Check, ChevronDown, Copy, Eye, Heart, LayoutGrid, List as ListIcon, Lock, Pencil, Trash2 } from 'lucide-react'
import { useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'
import { Link, useLocation, useNavigate, useParams } from 'react-router'
import { useToggleLike } from '@/api/likes'
import { useDeleteList, useList } from '@/api/lists'
import { errorMessage } from '@/api/problem'
import type { ListDetailsDto } from '@/api/types'
import { useAuth } from '@/auth/useAuth'
import { Avatar } from '@/components/Avatar'
import { CommentSection } from '@/components/CommentSection'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { ErrorState } from '@/components/ErrorState'
import { Poster } from '@/components/Poster'
import { cn } from '@/lib/utils'
import { currentLanguage } from '@/i18n'

type Item = ListDetailsDto['items'][number]
const SORTS = ['listOrder', 'reverseOrder', 'nameAsc', 'releaseNewest', 'releaseOldest'] as const
type Sort = (typeof SORTS)[number]
type Seen = 'all' | 'hideWatched' | 'onlyWatched'

/** "1 il əvvəl", "3 gün əvvəl" — ən böyük uyğun vahiddə. Brauzerin az Intl.RelativeTimeFormat-ı "-3 d" verir, ona görə öz mətnimiz. */
function ago(iso: string, t: TFunction): string {
  const sec = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000)
  const units: [string, number][] = [['year', 31536000], ['month', 2592000], ['week', 604800], ['day', 86400], ['hour', 3600], ['minute', 60]]
  for (const [unit, size] of units) if (sec >= size) return t(`lists.page.ago.${unit}`, { count: Math.floor(sec / size) })
  return t('lists.page.ago.now')
}

/** Siyahı: solda müəllif, alətlər sətri, başlıq, plakatlar; sağda bəyən/paylaş və "izləmisən" faizi. */
export function ListPage() {
  const { id = '' } = useParams<{ id: string }>()
  const { t } = useTranslation()
  const { user } = useAuth()
  const navigate = useNavigate()
  const list = useList(id)
  const remove = useDeleteList(id)
  const [confirm, setConfirm] = useState(false)
  const [view, setView] = useState<'grid' | 'list'>('grid')
  const [sort, setSort] = useState<Sort>('listOrder')
  const [decade, setDecade] = useState('')
  const [genre, setGenre] = useState('')
  const [seen, setSeen] = useState<Seen>('all')

  const items = list.data?.items
  const decades = useMemo(() => [...new Set((items ?? []).flatMap(i => i.title.releaseYear ? [Math.floor(i.title.releaseYear / 10) * 10] : []))]
    .sort((a, b) => b - a), [items])
  const genres = useMemo(() => [...new Set((items ?? []).flatMap(i => i.genreIds))]
    .map(g => ({ id: g, name: t(`title.genres.${g}`, { defaultValue: '' }) }))
    .filter(g => g.name).sort((a, b) => a.name.localeCompare(b.name, currentLanguage())), [items, t])

  const shown = useMemo(() => {
    let out = (items ?? []).filter(i =>
      (!decade || (i.title.releaseYear != null && Math.floor(i.title.releaseYear / 10) * 10 === Number(decade)))
      && (!genre || i.genreIds.includes(Number(genre)))
      && (seen === 'all' || (seen === 'onlyWatched') === i.watchedByMe))
    const year = (dir: 1 | -1) => (a: Item, b: Item) =>
      a.title.releaseYear == null ? 1 : b.title.releaseYear == null ? -1 : dir * (a.title.releaseYear - b.title.releaseYear)
    if (sort === 'reverseOrder') out = [...out].reverse()
    else if (sort === 'nameAsc') out = [...out].sort((a, b) => a.title.name.localeCompare(b.title.name, currentLanguage()))
    else if (sort === 'releaseNewest') out = [...out].sort(year(-1))
    else if (sort === 'releaseOldest') out = [...out].sort(year(1))
    return out
  }, [items, decade, genre, seen, sort])

  if (list.isError) return <ErrorState message={errorMessage(list.error, t)} />
  if (!list.data) return null
  const l = list.data

  const onDelete = () => remove.mutate(undefined, {
    onSuccess: () => navigate(user ? `/u/${user.userName}/lists` : '/lists', { replace: true }),
  })

  const watched = l.items.filter(i => i.watchedByMe).length
  const filtered = decade !== '' || genre !== '' || seen !== 'all'

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-10 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <article className="flex min-w-0 flex-col">
        <Link to={`/u/${l.owner.userName}`} className="flex w-fit items-center gap-2.5 pb-3 text-sm text-muted-foreground">
          <Avatar name={l.owner.displayName} src={l.owner.avatarUrl} size="sm" />
          <span>{t('lists.page.by')} <b className="font-semibold text-foreground hover:text-brand">{l.owner.displayName}</b></span>
          {!l.isPublic && <span className="inline-flex items-center gap-1 rounded bg-muted px-1.5 py-0.5 text-xs"><Lock className="size-3" />{t('lists.private')}</span>}
        </Link>

        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-y border-border py-2 text-xs text-muted-foreground">
          <span>{t('lists.page.updated', { when: ago(l.updatedAt, t) })}</span>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            {decades.length > 1 && (
              <FilterSelect label={t('lists.page.decade')} value={decade} onChange={setDecade}>
                <option value="">{t('lists.page.decade')}</option>
                {decades.map(d => <option key={d} value={d}>{t('lists.page.decadeValue', { decade: d })}</option>)}
              </FilterSelect>
            )}
            {genres.length > 1 && (
              <FilterSelect label={t('lists.page.genre')} value={genre} onChange={setGenre}>
                <option value="">{t('lists.page.genre')}</option>
                {genres.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
              </FilterSelect>
            )}
            <FilterSelect label={t('lists.page.sortBy')} prefix={t('lists.page.sortBy')} value={sort} onChange={v => setSort(v as Sort)}>
              {SORTS.map(s => <option key={s} value={s}>{t(`lists.page.sorts.${s}`)}</option>)}
            </FilterSelect>
            {user && (
              <FilterSelect label={t('lists.page.seen')} icon={<Eye className="size-4" />} value={seen} onChange={v => setSeen(v as Seen)} compact>
                {(['all', 'hideWatched', 'onlyWatched'] as const).map(s => <option key={s} value={s}>{t(`lists.page.seenOptions.${s}`)}</option>)}
              </FilterSelect>
            )}
            <div className="flex" role="group">
              {(['grid', 'list'] as const).map(v => (
                <button key={v} type="button" aria-pressed={view === v} onClick={() => setView(v)}
                  aria-label={t(v === 'grid' ? 'lists.editor.viewGrid' : 'lists.editor.viewList')}
                  className={cn('flex size-7 items-center justify-center rounded hover:text-foreground', view === v && 'bg-muted text-foreground')}>
                  {v === 'grid' ? <LayoutGrid className="size-3.5" /> : <ListIcon className="size-3.5" />}
                </button>
              ))}
            </div>
          </div>
        </div>

        <h1 className="mt-5 text-2xl font-bold break-words sm:text-3xl">{l.name}</h1>
        {l.description && <Description text={l.description} />}
        <StatusBar list={l} watched={watched} showWatched={!!user && l.items.length > 0} />
        {remove.isError && <p role="alert" className="mt-3 text-sm text-destructive">{errorMessage(remove.error, t)}</p>}

        <div className="mt-8">
          {l.items.length === 0 ? <p className="text-sm text-muted-foreground">{t('lists.noItems')}</p>
            : shown.length === 0 ? <p className="text-sm text-muted-foreground">{t('lists.page.noMatch')}</p>
            : view === 'grid' ? (
              <ol className="grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 md:grid-cols-5">
                {shown.map(item => (
                  <li key={item.title.id} className="flex flex-col items-center gap-1.5">
                    <Link to={`/titles/${item.title.id}`} title={item.title.releaseYear ? `${item.title.name} (${item.title.releaseYear})` : item.title.name}
                      className={cn('block w-full rounded-md ring-1 ring-border transition hover:ring-2', item.watchedByMe ? 'hover:ring-green-500' : 'hover:ring-white')}>
                      <Poster path={item.title.posterPath} name={item.title.name} year={item.title.releaseYear} mediaType={item.title.mediaType} className="rounded-md" />
                    </Link>
                    <span className="text-sm tabular-nums">{item.position}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <ol className="flex flex-col">
                {shown.map(item => (
                  <li key={item.title.id} className="flex gap-4 border-b border-border py-4 first:pt-0 last:border-b-0">
                    <span className="w-6 shrink-0 pt-1 text-right text-sm text-muted-foreground tabular-nums">{item.position}</span>
                    <Link to={`/titles/${item.title.id}`} className="w-16 shrink-0">
                      <Poster path={item.title.posterPath} name={item.title.name} year={item.title.releaseYear} mediaType={item.title.mediaType} className="rounded" />
                    </Link>
                    <div className="min-w-0">
                      <Link to={`/titles/${item.title.id}`} className="font-serif text-lg font-bold hover:text-brand">{item.title.name}</Link>
                      {item.title.releaseYear && <span className="ml-2 text-muted-foreground">{item.title.releaseYear}</span>}
                      {item.note && <p className="mt-1 text-sm whitespace-pre-line text-muted-foreground">{item.note}</p>}
                    </div>
                  </li>
                ))}
              </ol>
            )}
          {filtered && shown.length > 0 && (
            <p className="mt-4 text-xs text-muted-foreground">{t('lists.page.showing', { shown: shown.length, total: l.items.length })}</p>
          )}
        </div>

        {l.isPublic && <div className="mt-12"><CommentSection target={{ kind: 'lists', id: l.id }} /></div>}
      </article>

      <aside className="flex flex-col gap-4 lg:pt-1">
        <div className="overflow-hidden rounded-md bg-muted/70 text-sm text-muted-foreground [&>*+*]:border-t [&>*+*]:border-background/60">
          {l.isPublic && <LikeRow list={l} className="max-lg:hidden" />}
          {l.isPublic && <ShareRow />}
          {l.isMine && (
            <>
              <Link to={`/lists/${l.id}/edit`} className="flex min-h-12 items-center justify-center gap-2 hover:text-foreground">
                <Pencil className="size-4" />{t('lists.edit')}
              </Link>
              <button type="button" onClick={() => setConfirm(true)}
                className="flex min-h-12 w-full items-center justify-center gap-2 hover:text-destructive">
                <Trash2 className="size-4" />{t('lists.delete')}
              </button>
            </>
          )}
        </div>

        {user && l.items.length > 0 && <div className="max-lg:hidden"><WatchedBox watched={watched} total={l.items.length} /></div>}
      </aside>

      <ConfirmDialog open={confirm} onOpenChange={setConfirm}
        title={t('lists.deleteTitle')} description={t('lists.deleteBody', { name: l.name })}
        confirmLabel={t('lists.delete')} onConfirm={onDelete} />
    </div>
  )
}

function FilterSelect({ label, prefix, icon, value, onChange, compact, children }: {
  label: string; prefix?: string; icon?: ReactNode; value: string; onChange: (v: string) => void; compact?: boolean; children: ReactNode
}) {
  return (
    <label className="relative inline-flex items-center gap-1 hover:text-foreground">
      {prefix && <span>{prefix}</span>}
      {icon}
      <select value={value} onChange={e => onChange(e.target.value)} aria-label={label}
        className={cn('cursor-pointer appearance-none bg-transparent pr-4 [field-sizing:content] tracking-[0.08em] uppercase outline-none [&_option]:bg-popover [&_option]:text-foreground [&_option]:normal-case',
          compact ? 'absolute inset-0 w-full opacity-0' : 'text-foreground/80')}>
        {children}
      </select>
      <ChevronDown className={cn('pointer-events-none size-3.5', !compact && 'absolute right-0')} aria-hidden />
    </label>
  )
}

/** Təsvir: ilk 3 sətir solğun sonluqla; uzundursa klikdə tam açılır (Letterboxd kimi). */
function Description({ text }: { text: string }) {
  const { t } = useTranslation()
  const ref = useRef<HTMLParagraphElement>(null)
  const [open, setOpen] = useState(false)
  const [long, setLong] = useState(false)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el || open) return
    const check = () => setLong(el.scrollHeight > el.clientHeight + 1)
    check()
    const ro = new ResizeObserver(check)
    ro.observe(el)
    return () => ro.disconnect()
  }, [text, open])
  const folded = !open && long
  return (
    <div className="mt-3">
      <p ref={ref} onClick={folded ? () => setOpen(true) : undefined}
        className={cn('font-serif text-lg whitespace-pre-line text-muted-foreground', !open && 'line-clamp-3',
          folded && 'cursor-pointer [mask-image:linear-gradient(to_bottom,black_55%,transparent)]')}>
        {text}
      </p>
      {folded && <button type="button" onClick={() => setOpen(true)} className="sr-only">{t('lists.page.readMore')}</button>}
    </div>
  )
}

/** Bəyən düyməsinin vəziyyəti: gözləyən klikdə dərhal göstərilir. */
function useListLike(list: ListDetailsDto) {
  const toggle = useToggleLike('lists', list.id)
  const liked = toggle.isPending ? toggle.variables : list.likedByMe
  const count = toggle.isPending ? list.likeCount + (toggle.variables === list.likedByMe ? 0 : toggle.variables ? 1 : -1) : list.likeCount
  return { toggle, liked, count }
}

/** Telefon: təsvirin altında solda "Bəyən?", sağda göz + izləmə faizi. Geniş ekranda bunlar sağ sütundadır. */
function StatusBar({ list, watched, showWatched }: { list: ListDetailsDto; watched: number; showWatched: boolean }) {
  const { t } = useTranslation()
  const { user } = useAuth()
  const location = useLocation()
  const { toggle, liked, count } = useListLike(list)
  if (!list.isPublic && !showWatched) return null
  const pct = Math.round((watched / Math.max(1, list.items.length)) * 100)
  const heart = (
    <>
      <Heart className={cn('size-6', liked ? 'fill-orange-400 text-orange-400' : 'text-muted-foreground')} strokeWidth={1.5} aria-hidden />
      <span className="text-sm tracking-[0.12em] uppercase">
        {list.isMine ? t('likes.count', { count }) : liked ? t('lists.page.liked') : t('lists.page.likeShort')}
      </span>
    </>
  )
  const likeCls = 'flex min-h-11 items-center gap-2.5 text-muted-foreground'
  return (
    <div className="mt-4 flex items-center justify-between gap-4 lg:hidden">
      {!list.isPublic ? <span />
        : list.isMine ? <div className={likeCls}>{heart}</div>
        : !user ? <Link to={`/login?next=${encodeURIComponent(location.pathname)}`} className={likeCls}>{heart}</Link>
        : <button type="button" aria-pressed={liked} disabled={toggle.isPending} onClick={() => toggle.mutate(!liked)} className={likeCls}>{heart}</button>}
      {showWatched && (
        <span className="flex items-center gap-2 text-sky-500" title={t('lists.page.watchedOf', { watched, total: list.items.length })}
          aria-label={`${t('lists.page.youWatched')} ${pct}%`}>
          <Eye className="size-6" aria-hidden />
          <span className="text-base tabular-nums">{pct}%</span>
        </span>
      )}
    </div>
  )
}

/** "Bu siyahını bəyən?" / "Bəyəndin" + say. Öz siyahın: yalnız say. Qonaq: girişə. */
function LikeRow({ list, className }: { list: ListDetailsDto; className?: string }) {
  const { t } = useTranslation()
  const { user } = useAuth()
  const location = useLocation()
  const { toggle, liked, count } = useListLike(list)
  const inner = (
    <>
      <Heart className={cn('size-4', liked ? 'fill-orange-400 text-orange-400' : 'fill-current')} aria-hidden />
      <span className={cn(!list.isMine && 'text-foreground/90')}>{t(list.isMine ? 'lists.page.likes' : liked ? 'lists.page.liked' : 'lists.page.like')}</span>
      <span className="text-muted-foreground">{t('likes.count', { count })}</span>
    </>
  )
  const cls = cn('flex min-h-12 w-full items-center justify-center gap-2 px-3', className)
  if (list.isMine) return <div className={cls}>{inner}</div>
  if (!user) return <Link to={`/login?next=${encodeURIComponent(location.pathname)}`} className={cn(cls, 'hover:bg-muted')}>{inner}</Link>
  return (
    <button type="button" aria-pressed={liked} disabled={toggle.isPending} onClick={() => toggle.mutate(!liked)} className={cn(cls, 'hover:bg-muted')}>
      {inner}
    </button>
  )
}

/** "Paylaş" → klikdə link sahəsi, kopyala, X və Facebook. */
function ShareRow() {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [copied, setCopied] = useState(false)
  const url = window.location.href
  const copy = () => void navigator.clipboard.writeText(url).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500) })

  if (!open) {
    return <button type="button" onClick={() => setOpen(true)} className="flex min-h-12 w-full items-center justify-center hover:bg-muted hover:text-foreground">{t('lists.page.share')}</button>
  }
  return (
    <div className="flex min-h-12 items-center gap-2 px-3 py-2">
      <input readOnly value={url} onFocus={e => e.target.select()} aria-label={t('lists.page.link')}
        className="min-w-0 flex-1 rounded bg-background/70 px-2 py-1 text-xs text-muted-foreground outline-none" />
      <button type="button" onClick={copy} aria-label={t('lists.page.copy')} title={t('lists.page.copy')} className="hover:text-foreground">
        {copied ? <Check className="size-4 text-brand" /> : <Copy className="size-4" />}
      </button>
      <a href={`https://x.com/intent/post?url=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer"
        aria-label="X" className="font-bold hover:text-foreground">𝕏</a>
      <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer"
        aria-label="Facebook" className="flex size-4 items-center justify-center rounded-full bg-current hover:text-foreground">
        <span className="text-[11px] leading-none font-bold text-muted">f</span>
      </a>
    </div>
  )
}

function WatchedBox({ watched, total }: { watched: number; total: number }) {
  const { t } = useTranslation()
  const pct = Math.round((watched / total) * 100)
  return (
    <div className="overflow-hidden rounded-md border border-border">
      <div className="flex items-center justify-between gap-3 px-3 py-2.5">
        <div className="text-sm text-muted-foreground">
          <p>{t('lists.page.youWatched')}</p>
          <p>{t('lists.page.watchedOf', { watched, total })}</p>
        </div>
        <p className="text-4xl font-extralight tabular-nums">{pct}<sup className="ml-0.5 text-sm">%</sup></p>
      </div>
      <div className="h-1.5 bg-muted" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={t('lists.page.youWatched')}>
        <div className="h-full bg-sky-500" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

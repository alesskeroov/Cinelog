import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from '@/api/problem'
import type { StatCountDto } from '@/api/types'
import { useUserStats } from '@/api/users'
import { ErrorState } from '@/components/ErrorState'
import { useProfileContext } from './profileContext'

/** Profil tabı: Letterboxd "Stats" — ümumi saylar, illər, qiymətlər, janrlar, onilliklər, növlər. */
export function ProfileStats() {
  const { t } = useTranslation()
  const profile = useProfileContext()
  const stats = useUserStats(profile.userName)

  if (stats.isError) return <ErrorState message={errorMessage(stats.error, t)} />
  if (!stats.data) return null
  const s = stats.data
  if (s.logCount === 0) return <p className="text-sm text-muted-foreground">{t('stats.empty')}</p>

  const typeLabel = { Movie: t('title.movie'), TvShow: t('title.tvShow'), Anime: t('title.anime') }

  return (
    <div className="flex flex-col gap-8">
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Tile label={t('stats.titles')} value={s.titleCount} />
        <Tile label={t('stats.thisYear')} value={s.thisYearCount} />
        <Tile label={t('stats.logs')} value={s.logCount} />
        <Tile label={t('stats.reviews')} value={s.reviewCount} />
        <Tile label={t('stats.likes')} value={s.titleLikeCount} />
        <Tile label={t('stats.average')} value={s.averageRating ?? '—'} />
      </dl>

      <Section title={t('stats.byYear')}>
        <Columns items={s.byYear} label={k => String(k)} />
      </Section>

      {s.ratingDistribution.some(c => c > 0) && (
        <Section title={t('stats.ratings')}>
          <Columns items={s.ratingDistribution.map((count, i) => ({ key: (i + 1) / 2, count }))}
            label={k => (Number.isInteger(k) ? `${k}★` : '')} />
        </Section>
      )}

      <div className="grid gap-8 md:grid-cols-2">
        {s.topGenres.length > 0 && (
          <Section title={t('stats.genres')}>
            <Bars items={s.topGenres.map(g => ({ label: t(`title.genres.${g.key}`, { defaultValue: String(g.key) }), count: g.count }))} />
          </Section>
        )}
        <div className="flex flex-col gap-8">
          {s.byDecade.length > 0 && (
            <Section title={t('stats.decades')}>
              <Bars items={[...s.byDecade].reverse().map(d => ({ label: t('stats.decade', { decade: d.key, end: d.key + 9 }), count: d.count }))} />
            </Section>
          )}
          <Section title={t('stats.types')}>
            <Bars items={s.byType.map(x => ({ label: typeLabel[x.type] ?? x.type, count: x.count }))} />
          </Section>
        </div>
      </div>
    </div>
  )
}

function Tile({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="rounded-lg bg-card px-4 py-3 ring-1 ring-border">
      <dd className="text-2xl font-semibold tabular-nums">{value}</dd>
      <dt className="text-xs text-muted-foreground">{label}</dt>
    </div>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-3 border-b border-border pb-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">{title}</h3>
      {children}
    </section>
  )
}

/** Şaquli sütunlar (illər, qiymətlər). Hər sütunun üstündə rəqəm, altında açar. */
function Columns({ items, label }: { items: StatCountDto[]; label: (key: number) => string }) {
  const max = Math.max(1, ...items.map(i => i.count))
  return (
    <ul className="flex h-40 items-end gap-1">
      {items.map(i => (
        <li key={i.key} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1"
          title={`${label(i.key) || i.key}: ${i.count}`}>
          <span className="text-[10px] text-muted-foreground tabular-nums">{i.count > 0 ? i.count : ''}</span>
          <div className="w-full max-w-10 rounded-t-[3px] bg-brand/80"
            style={{ height: `${Math.max(2, (i.count / max) * 100)}%`, opacity: i.count === 0 ? 0.2 : 1 }} />
          <span className="h-4 text-[10px] text-muted-foreground tabular-nums">{label(i.key)}</span>
        </li>
      ))}
    </ul>
  )
}

/** Üfüqi zolaqlar (janrlar, onilliklər, növlər): ad, zolaq, say. */
function Bars({ items }: { items: { label: string; count: number }[] }) {
  const max = Math.max(1, ...items.map(i => i.count))
  return (
    <ul className="flex flex-col gap-2">
      {items.map(i => (
        <li key={i.label} className="grid grid-cols-[7rem_1fr_2.5rem] items-center gap-3 text-sm">
          <span className="truncate text-muted-foreground">{i.label}</span>
          <div className="h-2.5 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-brand/80" style={{ width: `${(i.count / max) * 100}%` }} />
          </div>
          <span className="text-right tabular-nums">{i.count}</span>
        </li>
      ))}
    </ul>
  )
}

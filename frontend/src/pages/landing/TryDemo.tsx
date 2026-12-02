import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { TitleSummaryDto } from '@/api/types'
import { Poster } from '@/components/Poster'
import { StarRating } from '@/components/StarRating'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/** Nümunə insanlar: demo real istifadəçiləri göstərmir (qonaqlara real adlar açılmasın). */
const SAMPLE_PEOPLE = [
  { name: 'Leyla', offset: 0, shared: 12 },
  { name: 'Kamal', offset: -6, shared: 9 },
  { name: 'Nigar', offset: -19, shared: 6 },
]

/**
 * "Özün sına": ziyarətçi qeydiyyatsız 3 real populyar filmə ulduz verir, nümunə uyğunluq halqası dolur.
 * Heç nə serverə göndərilmir.
 */
export function TryDemo({ titles }: { titles: TitleSummaryDto[] }) {
  const { t } = useTranslation()
  const picks = titles.slice(0, 3)
  const [ratings, setRatings] = useState<(number | null)[]>([null, null, null])
  const rated = ratings.filter(r => r !== null) as number[]
  const count = rated.length
  // Nümunə formula: nə qədər çox reytinq, faiz bir o qədər "dəqiqləşir"
  const percent = count === 0 ? 0 : Math.min(98, Math.round(62 + count * 9 + (rated.reduce((a, b) => a + b, 0) / count) * 1.5))
  if (picks.length < 3) return null

  return (
    <section aria-labelledby="demo-title" className="mx-auto max-w-5xl px-4 py-20 md:px-8">
      <div className="grid items-center gap-10 md:grid-cols-2">
        <div>
          <h2 id="demo-title" className="text-3xl font-semibold">{t('landing.demoTitle')}</h2>
          <p className="mt-3 text-muted-foreground">{t('landing.demoText')}</p>
          <p className="mt-6 text-xs text-muted-foreground">{t('landing.demoHint')}</p>
        </div>

        <div className="rounded-3xl border border-border bg-card p-6 shadow-2xl">
          <div className="grid grid-cols-3 gap-4">
            {picks.map((title, i) => (
              <div key={`${title.mediaType}:${title.tmdbId}`} role="group" aria-label={title.name} className="flex flex-col items-center gap-2">
                <Poster path={title.posterPath} name={title.name}
                  className={cn('transition-transform duration-500', ratings[i] !== null && 'scale-105 ring-2 ring-brand')} />
                <StarRating value={ratings[i]} size="sm" label={title.name}
                  onChange={v => setRatings(prev => prev.map((r, k) => (k === i ? v : r)))} />
              </div>
            ))}
          </div>

          <div className="mt-6 flex items-center gap-5">
            <div className="flex size-24 shrink-0 items-center justify-center rounded-full transition-[--ring] duration-1000"
              style={{ ['--ring' as string]: percent, background: 'conic-gradient(var(--brand) calc(var(--ring) * 1%), var(--accent) 0)' }}>
              <div className="flex size-20 items-center justify-center rounded-full bg-card text-2xl font-semibold text-brand tabular-nums">
                {percent}%
              </div>
            </div>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-2 text-xs text-muted-foreground">
                <span className="tabular-nums">{t('landing.demoProgress', { count })}</span>
                {count === 3 && <span className="rounded-full bg-brand/15 px-2 py-0.5 text-brand">{t('landing.demoSample')}</span>}
              </p>
              <p className="text-sm">{t('landing.demoMatch')}</p>
              <ul className="mt-2 flex flex-col gap-1.5">
                {SAMPLE_PEOPLE.slice(0, count).map(p => (
                  <li key={p.name} className="flex animate-in items-center gap-2 text-sm duration-500 fade-in slide-in-from-bottom-2">
                    <span className="flex size-6 items-center justify-center rounded-full bg-accent text-xs font-medium">{p.name[0]}</span>
                    {p.name}
                    <span className="ml-auto font-semibold text-brand tabular-nums">{percent + p.offset}%</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {count === 3 && (
            <Button asChild className="mt-6 min-h-11 w-full animate-breathe bg-brand text-brand-foreground hover:bg-brand/90">
              <Link to="/register">{t('landing.demoCta')}</Link>
            </Button>
          )}
        </div>
      </div>
    </section>
  )
}

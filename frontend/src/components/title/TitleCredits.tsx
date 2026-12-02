import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { CreditDto, TitleDetailsDto, TitleDto } from '@/api/types'
import { countryName, languageName } from '@/lib/displayNames'
import { cn } from '@/lib/utils'

type Tab = 'cast' | 'crew' | 'details' | 'genres'
const TABS: Tab[] = ['cast', 'crew', 'details', 'genres']
const CAST_PREVIEW = 10

const chip = 'rounded-md bg-card px-2.5 py-1 text-sm ring-1 ring-border'

/** Letterboxd üslubunda bölmələr: Aktyorlar / Heyət / Detallar / Janrlar. */
export function TitleCredits({ title, details }: { title: TitleDto; details: TitleDetailsDto }) {
  const { t } = useTranslation()
  const available = TABS.filter(tab => {
    if (tab === 'cast') return details.cast.length > 0
    if (tab === 'crew') return details.crew.length > 0
    if (tab === 'genres') return details.genres.length > 0
    return true
  })
  const [active, setActive] = useState<Tab>(available[0])
  const [showAllCast, setShowAllCast] = useState(false)

  return (
    <section className="mt-8">
      <div role="tablist" aria-label={t('title.sections')} className="flex gap-5 overflow-x-auto overflow-y-hidden border-b border-border [scrollbar-width:none]">
        {available.map(tab => (
          <button key={tab} type="button" role="tab" id={`tab-${tab}`} aria-selected={active === tab}
            aria-controls={`panel-${tab}`} onClick={() => setActive(tab)}
            className={cn('-mb-px min-h-11 shrink-0 border-b-2 text-xs font-medium tracking-wider uppercase transition-colors',
              active === tab ? 'border-brand text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground')}>
            {t(`title.tabs.${tab}`)}
          </button>
        ))}
      </div>

      <div role="tabpanel" id={`panel-${active}`} aria-labelledby={`tab-${active}`} className="pt-4">
        {active === 'cast' && (
          <div className="flex flex-wrap gap-1.5">
            {(showAllCast ? details.cast : details.cast.slice(0, CAST_PREVIEW)).map(c => (
              <span key={c.personId} className={chip} title={c.role ?? undefined}>{c.name}</span>
            ))}
            {!showAllCast && details.cast.length > CAST_PREVIEW && (
              <button type="button" onClick={() => setShowAllCast(true)}
                className="rounded-md px-2.5 py-1 text-sm text-muted-foreground hover:text-foreground">
                {t('title.castMore', { count: details.cast.length - CAST_PREVIEW })}
              </button>
            )}
          </div>
        )}

        {active === 'crew' && <CrewList crew={details.crew} />}

        {active === 'details' && (
          <dl className="grid max-w-lg grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
            {title.originalName && <Row label={t('title.info.originalName')} value={title.originalName} />}
            <Row label={t('title.info.type')} value={t(title.mediaType === 'Movie' ? 'title.movie' : 'title.tvShow')} />
            {title.releaseYear && <Row label={t('title.info.year')} value={String(title.releaseYear)} />}
            {details.runtimeMinutes && <Row label={t('title.info.runtime')} value={t('title.minutes', { count: details.runtimeMinutes })} />}
            {details.countryCodes.length > 0 && <Row label={t('title.info.countries')} value={details.countryCodes.map(countryName).join(', ')} />}
            {details.languageCodes.length > 0 && <Row label={t('title.info.languages')} value={details.languageCodes.map(languageName).join(', ')} />}
          </dl>
        )}

        {active === 'genres' && <GenreChips genres={details.genres} />}
      </div>
    </section>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <>
      <dt className="text-muted-foreground">{label}</dt>
      <dd>{value}</dd>
    </>
  )
}

/** Eyni vəzifədəki insanlar bir sətirdə: "Ssenari — A, B". */
function CrewList({ crew }: { crew: CreditDto[] }) {
  const { t } = useTranslation()
  const groups = new Map<string, CreditDto[]>()
  for (const c of crew) {
    const role = c.role ?? ''
    groups.set(role, [...(groups.get(role) ?? []), c])
  }
  return (
    <dl className="grid grid-cols-[auto_1fr] items-start gap-x-6 gap-y-2.5 text-sm">
      {[...groups].map(([role, people]) => (
        <div key={role} className="contents">
          <dt className="pt-1 text-muted-foreground">{t(`title.jobs.${role}`, { defaultValue: role })}</dt>
          <dd className="flex flex-wrap gap-1.5">
            {people.map(p => <span key={p.personId} className={chip}>{p.name}</span>)}
          </dd>
        </div>
      ))}
    </dl>
  )
}

export function GenreChips({ genres, className }: { genres: TitleDetailsDto['genres']; className?: string }) {
  const { t } = useTranslation()
  return (
    <ul className={cn('flex flex-wrap gap-1.5', className)}>
      {genres.map(g => (
        <li key={g.id} className="rounded-full bg-brand/15 px-2.5 py-0.5 text-xs font-medium text-brand">
          {t(`title.genres.${g.id}`, { defaultValue: g.name })}
        </li>
      ))}
    </ul>
  )
}

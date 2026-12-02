import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { ProfileLookDto, TitleRefDto, UserSummaryDto } from '@/api/types'
import { accentColor } from '@/lib/accent'
import { Avatar } from './Avatar'
import { Poster } from './Poster'

type Props = {
  user: UserSummaryDto
  percent: number | null
  sharedCount: number
  bio?: string | null
  ratedCount?: number
  followers?: number
  look?: ProfileLookDto | null
  favorites?: TitleRefDto[] | null
}

const MAX_FAVORITES = 4

/**
 * İnsan sətri (Letterboxd-un üzv siyahısı kimi): avatar, ad, statistika və janrlar, sağda sevimli
 * filmlər və uyğunluq faizi. Rəng yalnız avatarın küncündəki nöqtədədir. Sətirlər alt-alta düzülür,
 * aralarındakı xətti sətir özü çəkir. Plakatlar yalnız yer olanda görünür (container query):
 * lentin dar yan sütununda gizlənir. percent null: ortaq film 5-dən azdır.
 */
export function PersonCard({ user, percent, sharedCount, bio, ratedCount = 0, followers = 0, look, favorites }: Props) {
  const { t } = useTranslation()
  const color = accentColor(look?.accentColor)
  const stats: [number, string][] = [
    [sharedCount, t('discover.statShared')],
    [ratedCount, t('discover.statFilms')],
    [followers, t('discover.statFollowers')],
  ]
  const posters = (favorites ?? []).slice(0, MAX_FAVORITES)
  const genres = (look?.topGenreIds ?? []).map(id => t(`title.genres.${id}`, { defaultValue: '' }) || id)

  return (
    <div className="@container border-b border-border last:border-b-0">
      <Link to={`/u/${user.userName}`} aria-label={user.displayName} className="group flex items-center gap-4 py-4">
        <span className="relative shrink-0">
          <Avatar name={user.displayName} src={user.avatarUrl} className="size-12 text-lg" />
          <span aria-hidden className="absolute right-0 bottom-0 size-3 rounded-full border-2 border-background" style={{ background: color }} />
        </span>

        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold group-hover:underline">
            {user.displayName} <span className="font-normal text-muted-foreground">@{user.userName}</span>
          </p>
          <p className="mt-0.5 text-xs leading-snug text-muted-foreground">
            {stats.map(([value, label], i) => (
              <span key={label}>{i > 0 && ' · '}<span className="whitespace-nowrap"><span className="tabular-nums">{value}</span> {label}</span></span>
            ))}
          </p>
          {bio && <p className="mt-0.5 truncate text-xs text-foreground/70">{bio}</p>}
          {genres.length > 0 && (
            <p className="mt-0.5 truncate text-xs text-muted-foreground/80" aria-label={t('discover.topGenres')}>{genres.join(', ')}</p>
          )}
        </div>

        {/* Həmişə 4 yer: sevimli filmi az olanda boş yerlər bir ton tünd qalır, sətirlər düz durur */}
        <div className="hidden w-48 shrink-0 grid-cols-4 gap-1 @lg:grid" aria-label={t('discover.favorites')}>
          {posters.map(p => (
            <Poster key={p.id} path={p.posterPath} name={p.name} className="rounded-[3px] ring-1 ring-white/10 ring-inset" />
          ))}
          {Array.from({ length: MAX_FAVORITES - posters.length }, (_, i) => (
            <div key={`empty-${i}`} aria-hidden className="aspect-[2/3] rounded-[3px] bg-accent/60" />
          ))}
        </div>

        <div className="w-16 shrink-0 text-right">
          {percent !== null ? (
            <>
              <p className="text-xl leading-none font-semibold tabular-nums">{percent}%</p>
              <p className="mt-1 text-[10px] font-medium tracking-[0.12em] text-muted-foreground uppercase">{t('discover.matchLabel')}</p>
            </>
          ) : (
            <p className="text-[11px] leading-tight text-muted-foreground">{t('discover.fewSharedShort')}</p>
          )}
        </div>
      </Link>
    </div>
  )
}

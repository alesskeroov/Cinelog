import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { ProfileLookDto, TitleRefDto, UserSummaryDto } from '@/api/types'
import { accentColor } from '@/lib/accent'
import { Avatar } from './Avatar'
import { Poster } from './Poster'
import { ProfileBanner } from './ProfileBanner'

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
 * İnsan kartı: banner (seçilmiş film kadrı və ya profil rəngi), rəngli avatar halqası və uyğunluq nişanı,
 * sevimli janrlar, sevimli filmlər və mini statistika. percent null: ortaq film 5-dən azdır.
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
  const genres = look?.topGenreIds ?? []

  return (
    <Link to={`/u/${user.userName}`} aria-label={user.displayName}
      className="group flex flex-col overflow-hidden rounded-2xl border border-border bg-card transition-colors hover:border-[color-mix(in_oklab,var(--accent-c)_50%,transparent)]"
      style={{ '--accent-c': color } as React.CSSProperties}>
      <ProfileBanner bannerPath={look?.bannerPath} accent={look?.accentColor} small className="h-20" />
      <div className="-mt-8 flex flex-1 flex-col px-4 pb-4">
        <div className="relative flex items-end justify-between gap-2">
          <span className="rounded-full p-0.5" style={{ background: color }}>
            <Avatar name={user.displayName} src={user.avatarUrl} className="size-14 border-4 border-card text-xl" />
          </span>
          {percent !== null ? (
            <span className="rounded-full px-2.5 py-1 text-xs font-bold tabular-nums"
              style={{ background: `color-mix(in oklab, ${color} 18%, transparent)`, color }}>
              {t('discover.badge', { value: percent })}
            </span>
          ) : (
            <span className="rounded-full bg-accent px-2.5 py-1 text-xs text-muted-foreground">{t('discover.fewSharedShort')}</span>
          )}
        </div>
        <p className="mt-2 truncate font-semibold">{user.displayName}</p>
        <p className="truncate text-xs text-muted-foreground">@{user.userName}</p>
        {bio && <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">{bio}</p>}

        {genres.length > 0 && (
          <ul className="mt-2.5 flex flex-wrap gap-1.5" aria-label={t('discover.topGenres')}>
            {genres.map(id => (
              <li key={id} className="rounded-full px-2 py-0.5 text-[11px] font-medium"
                style={{ background: `color-mix(in oklab, ${color} 14%, transparent)`, color }}>
                {t(`title.genres.${id}`, { defaultValue: '' }) || id}
              </li>
            ))}
          </ul>
        )}

        {posters.length > 0 && (
          <div className="mt-3 grid grid-cols-4 gap-1.5" aria-label={t('discover.favorites')}>
            {posters.map(p => <Poster key={p.id} path={p.posterPath} name={p.name} className="rounded-md" />)}
          </div>
        )}

        <div className="mt-auto flex gap-4 pt-3 text-xs text-muted-foreground">
          {stats.map(([value, label]) => (
            <span key={label}><b className="font-semibold text-foreground tabular-nums">{value}</b> {label}</span>
          ))}
        </div>
      </div>
    </Link>
  )
}

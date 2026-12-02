import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { UserSummaryDto } from '@/api/types'
import { Avatar } from './Avatar'

type Props = {
  user: UserSummaryDto
  percent: number | null
  sharedCount: number
  bio?: string | null
  ratedCount?: number
  followers?: number
}

/**
 * İnsan kartı (B variantı): üst zolaq, avatar, uyğunluq nişanı, bio sətri və mini statistika.
 * Yalnız insan — filmlər profildədir. percent null: ortaq film 5-dən azdır.
 */
export function PersonCard({ user, percent, sharedCount, bio, ratedCount = 0, followers = 0 }: Props) {
  const { t } = useTranslation()
  const stats: [number, string][] = [
    [sharedCount, t('discover.statShared')],
    [ratedCount, t('discover.statFilms')],
    [followers, t('discover.statFollowers')],
  ]

  return (
    <Link to={`/u/${user.userName}`} aria-label={user.displayName}
      className="group overflow-hidden rounded-2xl border border-border bg-card transition-colors hover:border-brand/40">
      <div className="h-14 bg-gradient-to-r from-brand/30 via-brand/10 to-transparent" />
      <div className="-mt-7 px-4 pb-4">
        <div className="flex items-end justify-between gap-2">
          <Avatar name={user.displayName} src={user.avatarUrl} className="size-14 border-4 border-card text-xl" />
          {percent !== null ? (
            <span className="rounded-full bg-brand/15 px-2.5 py-1 text-xs font-bold text-brand tabular-nums">
              {t('discover.badge', { value: percent })}
            </span>
          ) : (
            <span className="rounded-full bg-accent px-2.5 py-1 text-xs text-muted-foreground">{t('discover.fewSharedShort')}</span>
          )}
        </div>
        <p className="mt-2 truncate font-semibold">{user.displayName}</p>
        <p className="truncate text-xs text-muted-foreground">@{user.userName}</p>
        {bio && <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">{bio}</p>}
        <div className="mt-3 flex gap-4 text-xs text-muted-foreground">
          {stats.map(([value, label]) => (
            <span key={label}><b className="font-semibold text-foreground tabular-nums">{value}</b> {label}</span>
          ))}
        </div>
      </div>
    </Link>
  )
}

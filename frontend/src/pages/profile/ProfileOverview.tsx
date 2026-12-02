import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { ProfileDto } from '@/api/types'
import { useUserRatings } from '@/api/users'
import { FavoritesDialog } from '@/components/FavoritesDialog'
import { Poster } from '@/components/Poster'
import { RatingBadge } from '@/components/RatingBadge'
import { Button } from '@/components/ui/button'
import { useProfileContext } from './profileContext'

const RECENT = 8

export function ProfileOverview() {
  const profile = useProfileContext()
  return (
    <div className="flex flex-col gap-10">
      {profile.match && <MatchSection profile={profile} />}
      <FavoritesSection profile={profile} />
      <RecentSection profile={profile} />
    </div>
  )
}

function SectionTitle({ children, action }: { children: string; action?: React.ReactNode }) {
  return (
    <div className="mb-4 flex items-center justify-between border-b border-border pb-2">
      <h2 className="text-xs font-medium tracking-widest text-muted-foreground uppercase">{children}</h2>
      {action}
    </div>
  )
}

function MatchSection({ profile }: { profile: ProfileDto }) {
  const { t } = useTranslation()
  const match = profile.match!
  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      {match.percent !== null ? (
        <div className="flex items-baseline gap-3">
          <span className="text-4xl font-semibold text-brand tabular-nums">{match.percent}%</span>
          <span className="text-muted-foreground">{t('profile.matchLabel')}</span>
          <span className="ml-auto text-sm text-muted-foreground">{t('profile.sharedCount', { count: match.sharedCount })}</span>
        </div>
      ) : (
        <div>
          <p className="font-medium">{t('profile.fewShared', { count: match.sharedCount })}</p>
          <p className="mt-1 text-sm text-muted-foreground">{t('profile.fewSharedHint')}</p>
        </div>
      )}
      {match.shared.length > 0 && (
        <div className="mt-5 grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
          {match.shared.map(s => (
            <Link key={s.title.id} to={`/titles/${s.title.id}`} className="flex flex-col gap-1">
              <Poster path={s.title.posterPath} name={s.title.name} />
              <span className="line-clamp-1 text-xs font-medium">{s.title.name}</span>
              <span className="text-[11px] text-muted-foreground">
                {t('profile.sharedRatings', { mine: s.myRating, name: profile.displayName, theirs: s.theirRating })}
              </span>
            </Link>
          ))}
        </div>
      )}
    </section>
  )
}

function FavoritesSection({ profile }: { profile: ProfileDto }) {
  const { t } = useTranslation()
  const [editing, setEditing] = useState(false)
  if (!profile.isMe && profile.favorites.length === 0) return null

  return (
    <section>
      <SectionTitle action={profile.isMe && (
        <Button variant="ghost" size="sm" className="min-h-9" onClick={() => setEditing(true)}>{t('profile.editFavorites')}</Button>
      )}>{t('profile.favorites')}</SectionTitle>
      {profile.favorites.length === 0
        ? <p className="text-sm text-muted-foreground">{t('profile.favoritesEmpty')}</p>
        : (
          <div className="grid grid-cols-4 gap-3 sm:gap-4">
            {profile.favorites.map(f => (
              <Link key={f.id} to={`/titles/${f.id}`} className="transition-transform hover:-translate-y-0.5">
                <Poster path={f.posterPath} name={f.name} className="rounded-xl shadow-lg" />
              </Link>
            ))}
          </div>
        )}
      {profile.isMe && editing && (
        <FavoritesDialog userName={profile.userName} current={profile.favorites} open={editing} onOpenChange={setEditing} />
      )}
    </section>
  )
}

function RecentSection({ profile }: { profile: ProfileDto }) {
  const { t } = useTranslation()
  const ratings = useUserRatings(profile.userName)
  const items = (ratings.data?.pages[0]?.items ?? []).slice(0, RECENT)
  if (ratings.isSuccess && items.length === 0) return null

  return (
    <section>
      <SectionTitle action={
        <Link to={`/u/${profile.userName}/films`} className="text-xs tracking-widest text-muted-foreground uppercase hover:text-foreground">
          {t('profile.all')}
        </Link>
      }>{t(profile.isMe ? 'profile.recentMine' : 'profile.recent')}</SectionTitle>
      <div className="grid grid-cols-4 gap-3 sm:gap-4 lg:grid-cols-8">
        {items.map(r => (
          <Link key={r.title.id} to={`/titles/${r.title.id}`} className="flex flex-col gap-1">
            <Poster path={r.title.posterPath} name={r.title.name} />
            <RatingBadge value={r.rating} />
          </Link>
        ))}
      </div>
    </section>
  )
}

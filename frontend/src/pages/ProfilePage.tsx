import { LogOut, UserCheck, UserPlus } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { errorMessage } from '@/api/problem'
import type { ProfileDto } from '@/api/types'
import { useProfile, useToggleFollow, useUpdateSettings, useUserRatings } from '@/api/users'
import { useAuth } from '@/auth/useAuth'
import { Avatar } from '@/components/Avatar'
import { ErrorState } from '@/components/ErrorState'
import { FavoritesDialog } from '@/components/FavoritesDialog'
import { MessageButton } from '@/components/MessageButton'
import { Poster } from '@/components/Poster'
import { RatingBadge } from '@/components/RatingBadge'
import { ThemeToggle } from '@/components/ThemeToggle'
import { UserActionsMenu } from '@/components/UserActionsMenu'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Label } from '@/components/ui/label'

/** /profile → /u/{mənim adım} (köhnə linklər və qonaq üçün giriş). */
export function MyProfileRedirect() {
  const { user } = useAuth()
  return <Navigate to={user ? `/u/${user.userName}` : '/login?next=%2Fprofile'} replace />
}

export function ProfilePage() {
  const { userName = '' } = useParams()
  const { t } = useTranslation()
  const profile = useProfile(userName)

  if (profile.isPending) return <p className="text-sm text-muted-foreground">{t('common.loading')}</p>
  if (profile.isError) return <ErrorState message={errorMessage(profile.error, t)} />

  return <ProfileView profile={profile.data} />
}

function ProfileView({ profile }: { profile: ProfileDto }) {
  const { t } = useTranslation()
  const { status } = useAuth()

  return (
    <div className="flex flex-col gap-10">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <Avatar name={profile.displayName} size="lg" />
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold break-words">{profile.displayName}</h1>
          <p className="text-sm text-muted-foreground">@{profile.userName}</p>
          <p className="mt-2 flex flex-wrap gap-x-4 text-sm text-muted-foreground">
            <span>{t('profile.rated', { count: profile.ratedCount })}</span>
            <span>{t('profile.followers', { count: profile.followers })}</span>
            <span>{t('profile.following', { count: profile.following })}</span>
          </p>
        </div>
        {!profile.isMe && status === 'authenticated' && profile.isFollowing !== null && (
          <div className="flex flex-wrap items-center gap-2">
            {profile.canMessage && (
              <MessageButton userName={profile.userName} displayName={profile.displayName}
                conversationId={profile.conversationId ?? null} />
            )}
            <FollowButton userName={profile.userName} following={profile.isFollowing} />
            <UserActionsMenu userName={profile.userName} displayName={profile.displayName} />
          </div>
        )}
      </header>

      {profile.match && <MatchSection profile={profile} />}
      <FavoritesSection profile={profile} />
      <RatingsSection userName={profile.userName} isMe={profile.isMe} />
      {profile.isMe && <SettingsSection profile={profile} />}
    </div>
  )
}

function FollowButton({ userName, following }: { userName: string; following: boolean }) {
  const { t } = useTranslation()
  const toggle = useToggleFollow(userName)
  return (
    <Button onClick={() => toggle.mutate(!following)} disabled={toggle.isPending}
      variant={following ? 'secondary' : 'default'}
      title={following ? t('profile.unfollow') : undefined}
      className={following ? 'min-h-11' : 'min-h-11 bg-brand text-brand-foreground hover:bg-brand/90'}>
      {following ? <UserCheck /> : <UserPlus />}
      {t(following ? 'profile.following_btn' : 'profile.follow')}
    </Button>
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
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold">{t('profile.favorites')}</h2>
        {profile.isMe && <Button variant="ghost" className="min-h-11" onClick={() => setEditing(true)}>{t('profile.editFavorites')}</Button>}
      </div>
      {profile.favorites.length === 0
        ? <p className="mt-3 text-sm text-muted-foreground">{t('profile.favoritesEmpty')}</p>
        : (
          <div className="mt-4 grid grid-cols-4 gap-3 sm:max-w-xl">
            {profile.favorites.map(f => (
              <Link key={f.id} to={`/titles/${f.id}`}><Poster path={f.posterPath} name={f.name} /></Link>
            ))}
          </div>
        )}
      {profile.isMe && editing && (
        <FavoritesDialog userName={profile.userName} current={profile.favorites} open={editing} onOpenChange={setEditing} />
      )}
    </section>
  )
}

function RatingsSection({ userName, isMe }: { userName: string; isMe: boolean }) {
  const { t } = useTranslation()
  const ratings = useUserRatings(userName)
  const items = ratings.data?.pages.flatMap(p => p.items) ?? []

  return (
    <section>
      <h2 className="text-lg font-semibold">{t(isMe ? 'profile.ratingsMine' : 'profile.ratings')}</h2>
      {ratings.isError && <div className="mt-3"><ErrorState message={errorMessage(ratings.error, t)} /></div>}
      {ratings.isSuccess && items.length === 0 && <p className="mt-3 text-sm text-muted-foreground">{t('profile.ratingsEmpty')}</p>}
      <div className="mt-4 grid grid-cols-3 gap-x-3 gap-y-5 sm:grid-cols-4 lg:grid-cols-6">
        {items.map(r => (
          <Link key={r.title.id} to={`/titles/${r.title.id}`} className="flex flex-col gap-1">
            <Poster path={r.title.posterPath} name={r.title.name} />
            <span className="line-clamp-1 text-xs font-medium break-words">{r.title.name}</span>
            <RatingBadge value={r.rating} />
          </Link>
        ))}
      </div>
      {ratings.hasNextPage && (
        <Button variant="ghost" className="mt-4 min-h-11" disabled={ratings.isFetchingNextPage} onClick={() => void ratings.fetchNextPage()}>
          {t('profile.more')}
        </Button>
      )}
    </section>
  )
}

function SettingsSection({ profile }: { profile: ProfileDto }) {
  const { t } = useTranslation()
  const { logout } = useAuth()
  const navigate = useNavigate()
  const settings = useUpdateSettings(profile.userName)
  const discoverable = settings.isPending ? settings.variables.isDiscoverable : profile.isDiscoverable ?? true

  const signOut = async () => {
    try {
      await logout()
    } finally {
      navigate('/login')
    }
  }

  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5">
      <h2 className="text-lg font-semibold">{t('profile.settings')}</h2>
      <div className="flex items-start gap-3">
        <Checkbox id="discoverable" checked={discoverable} disabled={settings.isPending}
          onCheckedChange={v => settings.mutate({ isDiscoverable: v === true })} className="mt-0.5" />
        <div>
          <Label htmlFor="discoverable">{t('profile.discoverable')}</Label>
          <p className="mt-1 text-sm text-muted-foreground">{t('profile.discoverableHint')}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <ThemeToggle withLabel />
        <Button variant="ghost" className="min-h-11" onClick={() => void signOut()}><LogOut />{t('auth.logout')}</Button>
      </div>
    </section>
  )
}

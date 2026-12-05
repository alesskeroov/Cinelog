import { ExternalLink, UserCheck, UserPlus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, NavLink, Outlet, useLocation, useParams } from 'react-router'
import { errorMessage } from '@/api/problem'
import type { ProfileDto } from '@/api/types'
import { useProfile, useResolveUserName, useToggleFollow } from '@/api/users'
import { useAuth } from '@/auth/useAuth'
import { Avatar } from '@/components/Avatar'
import { ErrorState } from '@/components/ErrorState'
import { MessageButton } from '@/components/MessageButton'
import { UserActionsMenu } from '@/components/UserActionsMenu'
import { Button } from '@/components/ui/button'
import { ProfileBanner } from '@/components/ProfileBanner'
import { accentColor, showsAccent } from '@/lib/accent'
import { cn } from '@/lib/utils'

/** /profile → /u/{mənim adım} (köhnə linklər və qonaq üçün giriş). */
export function MyProfileRedirect() {
  const { user } = useAuth()
  return <Navigate to={user ? `/u/${user.userName}` : '/login?next=%2Fprofile'} replace />
}

/** Profil: başlıq (avatar, ad, düymələr, statistika) + tablar + seçilmiş tab. */
export function ProfilePage() {
  const { userName = '' } = useParams()
  const { t } = useTranslation()
  const profile = useProfile(userName)
  const { pathname, search } = useLocation()
  // Profil tapılmadısa, bəlkə bu köhnə addır — indiki ada yönləndir (tab və sorğu parametrləri qalır)
  const notFound = profile.isError && profile.error.status === 404
  const resolved = useResolveUserName(userName, notFound)

  if (profile.isPending) return <p className="text-sm text-muted-foreground">{t('common.loading')}</p>
  if (notFound && resolved.isPending) return <p className="text-sm text-muted-foreground">{t('common.loading')}</p>
  if (notFound && resolved.data && resolved.data.userName.toLowerCase() !== userName.toLowerCase()) {
    const rest = pathname.slice(`/u/${userName}`.length)
    return <Navigate to={`/u/${resolved.data.userName}${rest}${search}`} replace />
  }
  if (profile.isError) return <ErrorState message={errorMessage(profile.error, t)} />

  const p = profile.data
  const base = `/u/${p.userName}`
  // Letterboxd sırası. Statistika tabı müvəqqəti gizlədilib (ProfileStats kodu qalır).
  // Şəbəkə = izlədikləri/izləyiciləri (hər ikisi aktiv sayılır).
  const tabs: { path: string; key: string; end?: boolean; also?: string[] }[] = [
    { path: '', key: 'overview', end: true },
    { path: '/activity', key: 'activity' },
    { path: '/films', key: 'films' },
    { path: '/diary', key: 'diary' },
    { path: '/watchlist', key: 'watchlist' },
    { path: '/lists', key: 'lists' },
    { path: '/likes', key: 'likes' },
    { path: '/following', key: 'network', also: ['/followers'] },
  ]

  return (
    <div className="flex flex-col gap-8">
      <ProfileHeader profile={p} />

      <nav aria-label={t('profile.sections')}
        className="flex gap-6 overflow-x-auto rounded-[4px] border border-border px-5 sm:justify-center">
        {tabs.map(tab => (
          <NavLink key={tab.key} to={base + tab.path} end={tab.end} className={({ isActive }) => {
            const active = isActive || (tab.also ?? []).some(a => pathname.startsWith(base + a))
            return cn(
              'relative shrink-0 py-3.5 text-[15px] text-muted-foreground transition-colors hover:text-foreground',
              'after:absolute after:inset-x-1 after:bottom-2 after:h-px after:bg-brand after:opacity-0',
              active && 'text-foreground after:opacity-100')
          }}>
            {t(`profile.tabs.${tab.key}`)}
          </NavLink>
        ))}
      </nav>

      <Outlet context={p} />
    </div>
  )
}

function ProfileHeader({ profile: p }: { profile: ProfileDto }) {
  const { t } = useTranslation()
  const { status } = useAuth()
  const base = `/u/${p.userName}`
  const linkLabel = p.link?.replace(/^https?:\/\//, '').replace(/\/$/, '')
  const color = accentColor(p.look?.accentColor)
  const hasBanner = Boolean(p.look?.bannerPath)

  return (
    <header className="flex flex-col">
      {/* Banner yalnız seçilibsə: Letterboxd kimi əsas sıra təmiz qalır */}
      {hasBanner && (
        <ProfileBanner bannerPath={p.look?.bannerPath} accent={p.look?.accentColor} fadeTo="var(--background)"
          className="-mx-4 -mt-6 mb-4 h-36 md:-mx-8 md:-mt-10 md:h-56 md:rounded-b-2xl" />
      )}
      <div className={cn('relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between', hasBanner && '-mt-16 md:-mt-20')}>
        <div className="flex min-w-0 items-center gap-5 md:gap-6">
          <span className="shrink-0 rounded-full p-0.5" style={{ background: showsAccent(p.look?.accentColor) ? color : 'transparent' }}>
            <Avatar name={p.displayName} src={p.avatarUrl} size="lg"
              className="size-20 border-2 border-background text-3xl md:size-28 md:text-4xl" />
          </span>
          <div className={cn('min-w-0', hasBanner && 'pt-10 md:pt-14')}>
            <h1 className="text-2xl font-bold break-words md:text-[28px]">{p.displayName}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {p.isMe && (
                <Button asChild variant="secondary" size="sm"
                  className="h-8 rounded-[3px] px-3 text-xs font-semibold tracking-[0.08em] uppercase">
                  <Link to="/settings">{t('profile.edit')}</Link>
                </Button>
              )}
              {!p.isMe && status === 'authenticated' && p.isFollowing !== null && (
                <>
                  <FollowButton userName={p.userName} following={p.isFollowing} />
                  {p.canMessage && <MessageButton userName={p.userName} displayName={p.displayName} conversationId={p.conversationId ?? null} />}
                  <UserActionsMenu userName={p.userName} displayName={p.displayName} />
                </>
              )}
            </div>
            {p.bio && <p className="mt-2 max-w-md text-sm whitespace-pre-line break-words text-muted-foreground">{p.bio}</p>}
            {p.link && (
              <a href={p.link} target="_blank" rel="noopener noreferrer nofollow"
                className="mt-2 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
                <ExternalLink className="size-3.5" />{linkLabel}
              </a>
            )}
          </div>
        </div>

        <div className={cn('flex divide-x divide-border self-start lg:self-center', hasBanner && 'lg:pt-14')}>
          <Stat value={p.ratedCount} label={t('profile.stats.films')} to={`${base}/films`} />
          <Stat value={p.thisYearCount ?? 0} label={t('profile.stats.thisYear')} to={`${base}/diary`} />
          <Stat value={p.listCount ?? 0} label={t('profile.stats.lists')} to={`${base}/lists`} />
          <Stat value={p.following} label={t('profile.stats.following')} to={`${base}/following`} />
          <Stat value={p.followers} label={t('profile.stats.followers')} to={`${base}/followers`} />
        </div>
      </div>
    </header>
  )
}

function Stat({ value, label, to }: { value: number; label: string; to: string }) {
  return (
    <Link to={to} className="group px-3 text-center first:pl-0 last:pr-0 sm:px-4">
      <span className="block text-2xl font-bold tabular-nums group-hover:text-brand sm:text-[28px]">{value}</span>
      <span className="block text-[10px] tracking-[0.1em] text-muted-foreground uppercase sm:text-[11px]">{label}</span>
    </Link>
  )
}

function FollowButton({ userName, following }: { userName: string; following: boolean }) {
  const { t } = useTranslation()
  const toggle = useToggleFollow(userName)
  return (
    <Button onClick={() => toggle.mutate(!following)} disabled={toggle.isPending} size="sm"
      variant={following ? 'secondary' : 'default'} title={following ? t('profile.unfollow') : undefined}
      className={cn('h-8 rounded-[3px] text-xs font-semibold tracking-[0.08em] uppercase', !following && 'bg-brand text-brand-foreground hover:bg-brand/90')}>
      {following ? <UserCheck /> : <UserPlus />}
      {t(following ? 'profile.following_btn' : 'profile.follow')}
    </Button>
  )
}

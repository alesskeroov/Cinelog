import { ExternalLink, Pencil, UserCheck, UserPlus } from 'lucide-react'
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
import { accentColor } from '@/lib/accent'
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
  // Yalnız əsas bölmələr. Bəyəndikləri → Filmlər tabının alt-seçimi;
  // İzləyicilər/İzlədikləri → başlıqdakı sayğaclardan açılır.
  const tabs: [string, string, boolean?][] = [
    ['', 'overview', true], ['/films', 'films'], ['/diary', 'diary'], ['/reviews', 'reviews'], ['/lists', 'lists'], ['/watchlist', 'watchlist'],
    // Statistika tabı müvəqqəti gizlədilib (ProfileStats kodu qalır):
    // ['/stats', 'stats'],
  ]
  const onLikes = pathname.startsWith(`${base}/likes`)

  return (
    <div className="flex flex-col gap-6">
      <ProfileHeader profile={p} />

      <nav aria-label={t('profile.sections')}
        className="flex gap-1 overflow-x-auto rounded-xl border border-border p-1.5 text-sm sm:justify-center">
        {tabs.map(([path, key, end]) => (
          <NavLink key={key} to={base + path} end={end} className={({ isActive }) => cn(
            'shrink-0 rounded-lg px-3 py-2 text-muted-foreground transition-colors hover:text-foreground',
            (isActive || (key === 'films' && onLikes)) && 'bg-card font-medium text-foreground')}>
            {t(`profile.tabs.${key}`)}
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
  const genres = p.look?.topGenreIds ?? []

  return (
    <header className="flex flex-col gap-6">
      {/* Banner: seçilmiş film kadrı və ya profil rəngi; avatar onun üstünə çıxır */}
      <ProfileBanner bannerPath={p.look?.bannerPath} accent={p.look?.accentColor} fadeTo="var(--background)"
        className="-mx-4 -mt-6 h-36 md:-mx-8 md:-mt-10 md:h-56 md:rounded-b-2xl" />
      {/* Yalnız avatar bannerin üstünə çıxır; ad və statistika bannerin altından başlayır (pt = avatarın çıxdığı qədər) */}
      <div className="relative -mt-16 flex flex-col gap-6 md:-mt-20 lg:flex-row lg:items-start">
      <div className="flex min-w-0 flex-1 items-start gap-5">
        {/* Halqa profil rəngindədir */}
        <span className="shrink-0 rounded-full p-0.5" style={{ background: color }}>
          <Avatar name={p.displayName} src={p.avatarUrl} size="lg" className="size-24 border-4 border-background text-4xl md:size-28" />
        </span>
        <div className="min-w-0 pt-16 md:pt-20">
          <h1 className="text-2xl font-semibold break-words">{p.displayName}</h1>
          <p className="text-sm text-muted-foreground">@{p.userName}</p>
          {p.bio && <p className="mt-1 max-w-md text-sm whitespace-pre-line break-words">{p.bio}</p>}
          {genres.length > 0 && (
            <ul className="mt-2 flex flex-wrap gap-1.5" aria-label={t('discover.topGenres')}>
              {genres.map(id => (
                <li key={id} className="rounded-full px-2.5 py-0.5 text-xs font-medium"
                  style={{ background: `color-mix(in oklab, ${color} 16%, transparent)`, color }}>
                  {t(`title.genres.${id}`, { defaultValue: String(id) })}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {p.isMe && (
              <Button asChild variant="secondary" size="sm" className="min-h-9 text-xs font-semibold tracking-wide uppercase">
                <Link to="/settings"><Pencil />{t('profile.edit')}</Link>
              </Button>
            )}
            {!p.isMe && status === 'authenticated' && p.isFollowing !== null && (
              <>
                {p.canMessage && <MessageButton userName={p.userName} displayName={p.displayName} conversationId={p.conversationId ?? null} />}
                <FollowButton userName={p.userName} following={p.isFollowing} />
                <UserActionsMenu userName={p.userName} displayName={p.displayName} />
              </>
            )}
          </div>
          {p.link && (
            <a href={p.link} target="_blank" rel="noopener noreferrer nofollow"
              className="mt-2 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
              <ExternalLink className="size-3" />{linkLabel}
            </a>
          )}
        </div>
      </div>

      <div className="flex divide-x divide-border self-start lg:pt-20">
        <Stat value={p.ratedCount} label={t('profile.stats.films')} to={`${base}/films`} />
        <Stat value={p.thisYearCount ?? 0} label={t('profile.stats.thisYear')} />
        <Stat value={p.following} label={t('profile.stats.following')} to={`${base}/following`} />
        <Stat value={p.followers} label={t('profile.stats.followers')} to={`${base}/followers`} />
      </div>
      </div>
    </header>
  )
}

function Stat({ value, label, to }: { value: number; label: string; to?: string }) {
  const content = (
    <>
      <span className="block text-2xl font-semibold tabular-nums">{value}</span>
      <span className="block text-[10px] tracking-widest text-muted-foreground uppercase">{label}</span>
    </>
  )
  const cls = 'px-4 text-center first:pl-0'
  return to
    ? <Link to={to} className={cn(cls, 'hover:text-brand')}>{content}</Link>
    : <div className={cls}>{content}</div>
}

function FollowButton({ userName, following }: { userName: string; following: boolean }) {
  const { t } = useTranslation()
  const toggle = useToggleFollow(userName)
  return (
    <Button onClick={() => toggle.mutate(!following)} disabled={toggle.isPending} size="sm"
      variant={following ? 'secondary' : 'default'} title={following ? t('profile.unfollow') : undefined}
      className={cn('min-h-9', !following && 'bg-brand text-brand-foreground hover:bg-brand/90')}>
      {following ? <UserCheck /> : <UserPlus />}
      {t(following ? 'profile.following_btn' : 'profile.follow')}
    </Button>
  )
}

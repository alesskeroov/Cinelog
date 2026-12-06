import { ChevronLeft, ChevronRight, ExternalLink, UserCheck, UserPlus } from 'lucide-react'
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
  const tabs: Tab[] = [
    { path: '', key: 'overview', end: true },
    { path: '/activity', key: 'activity' },
    { path: '/films', key: 'films', count: p.ratedCount },
    { path: '/diary', key: 'diary', count: p.thisYearCount ?? undefined },
    { path: '/watchlist', key: 'watchlist' },
    { path: '/lists', key: 'lists', count: p.listCount ?? undefined },
    { path: '/likes', key: 'likes' },
    { path: '/following', key: 'network', also: ['/followers'] },
  ]
  // Hansı bölmədəyik ("/u/ad" hissəsindən sonrakı yol)
  const section = pathname.replace(/^\/u\/[^/]+/, '').replace(/\/$/, '')
  const current = tabs.find(tab => tab.path && (section === tab.path || (tab.also ?? []).includes(section)))
  const onOverview = section === ''
  // Letterboxd mobil: yuxarıda 4 əsas bölmə seqment kimi; qalanları profilin altında sətir-sətir
  const segments = tabs.filter(tab => SEGMENT_KEYS.includes(tab.key))
  const inSegment = onOverview || segments.some(tab => tab.path === section)

  return (
    <div className="flex flex-col gap-6 md:gap-8">
      {/* Telefonda (Letterboxd kimi): bölmə səhifəsində yığcam başlıq; tam başlıq yalnız profil səhifəsində */}
      {inSegment ? <MobileSegments base={base} tabs={segments} section={section} />
        : <MobileSectionBar profile={p} title={t(`profile.tabs.${current?.key ?? 'overview'}`)} />}
      <div className={cn(!onOverview && 'hidden md:block')}><ProfileHeader profile={p} /></div>

      <nav aria-label={t('profile.sections')}
        className="hidden gap-6 overflow-x-auto rounded-[4px] border border-border px-5 sm:justify-center md:flex">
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

      {onOverview && <MobileSections base={base} tabs={tabs.filter(tab => tab.path && !SEGMENT_KEYS.includes(tab.key))} />}
    </div>
  )
}

type Tab = { path: string; key: string; end?: boolean; also?: string[]; count?: number }

const SEGMENT_KEYS = ['overview', 'diary', 'lists', 'watchlist']

/** Telefon: Letterboxd kimi yuxarıda seqment idarəsi (Profil · Gündəlik · Siyahılar · İzləyəcəyəm). */
function MobileSegments({ base, tabs, section }: { base: string; tabs: Tab[]; section: string }) {
  return (
    <div className="-mt-1 flex rounded-lg bg-card p-0.5 ring-1 ring-border md:hidden">
      {tabs.map(tab => {
        const active = tab.path === section
        return (
          <Link key={tab.key} to={base + tab.path} aria-current={active ? 'page' : undefined}
            className={cn('flex min-h-9 flex-1 items-center justify-center truncate rounded-md px-1 text-[13px] font-semibold transition-colors',
              active ? 'bg-accent text-foreground shadow-sm' : 'text-muted-foreground')}>
            <SegmentLabel k={tab.key} />
          </Link>
        )
      })}
    </div>
  )
}

function SegmentLabel({ k }: { k: string }) {
  const { t } = useTranslation()
  return <>{t(`profile.tabs.${k}`)}</>
}

/** Telefon: profilin altında bölmələr sətir-sətir (Letterboxd mobil tətbiqi kimi) — üfüqi tab zolağı əvəzinə. */
function MobileSections({ base, tabs }: { base: string; tabs: Tab[] }) {
  const { t } = useTranslation()
  return (
    <div className="-mx-4 border-y border-border md:hidden">
      {tabs.map(tab => (
        <Link key={tab.key} to={base + tab.path}
          className="flex min-h-13 items-center gap-3 border-b border-border px-4 text-[15px] last:border-b-0 active:bg-card">
          <span className="flex-1">{t(`profile.tabs.${tab.key}`)}</span>
          {tab.count != null && tab.count > 0 && <span className="text-sm text-muted-foreground tabular-nums">{tab.count}</span>}
          <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
        </Link>
      ))}
    </div>
  )
}

/** Telefon: bölmə səhifəsinin başlığı — geri, kiçik avatar, ad və bölmənin adı. */
function MobileSectionBar({ profile: p, title }: { profile: ProfileDto; title: string }) {
  const { t } = useTranslation()
  return (
    <div className="-mx-4 -mt-5 flex items-center gap-2 border-b border-border px-2 py-2 md:hidden">
      <Link to={`/u/${p.userName}`} aria-label={t('profile.tabs.overview')}
        className="grid size-10 shrink-0 place-items-center rounded-full active:bg-card">
        <ChevronLeft className="size-5" />
      </Link>
      <Avatar name={p.displayName} src={p.avatarUrl} size="sm" />
      <div className="min-w-0 leading-tight">
        <div className="truncate text-[15px] font-semibold">{title}</div>
        <div className="truncate text-xs text-muted-foreground">{p.displayName}</div>
      </div>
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
        <ProfileBanner bannerPath={p.look?.bannerPath} accent={p.look?.accentColor} fadeTo="var(--background)" bleed
          className="-mx-4 -mt-5 mb-4 h-40 md:-mx-8 md:-mt-10 md:h-72" />
      )}
      <div className={cn('relative z-10 flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between', hasBanner && '-mt-16 md:-mt-20')}>
        <div className="flex min-w-0 flex-col items-center gap-3 text-center md:flex-row md:gap-6 md:text-left">
          <span className="shrink-0 rounded-full p-0.5" style={{ background: showsAccent(p.look?.accentColor) ? color : 'transparent' }}>
            <Avatar name={p.displayName} src={p.avatarUrl} size="lg"
              className="size-20 border-2 border-background text-3xl md:size-28 md:text-4xl" />
          </span>
          <div className={cn('flex min-w-0 flex-col items-center md:block', hasBanner && 'md:pt-14')}>
            <h1 className="text-xl font-bold break-words md:text-[28px]">{p.displayName}</h1>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-2 md:justify-start">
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

        <div className={cn('grid grid-cols-5 divide-x divide-border border-y border-border py-3 md:flex md:self-start md:border-0 md:py-0 lg:self-center', hasBanner && 'lg:pt-14')}>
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
    <Link to={to} className="group min-w-0 px-1 text-center md:px-4 md:first:pl-0 md:last:pr-0">
      <span className="block text-lg font-bold tabular-nums group-hover:text-brand md:text-[28px]">{value}</span>
      <span className="block truncate text-[9px] tracking-[0.06em] text-muted-foreground uppercase md:text-[11px] md:tracking-[0.1em]">{label}</span>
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

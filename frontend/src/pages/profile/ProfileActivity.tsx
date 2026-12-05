import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { errorMessage } from '@/api/problem'
import type { ProfileDto } from '@/api/types'
import { useFollowList, useUserActivity } from '@/api/users'
import { Avatar } from '@/components/Avatar'
import { ErrorState } from '@/components/ErrorState'
import { cn } from '@/lib/utils'
import { useProfileContext } from './profileContext'
import { HeadingLink, longDate, SectionHeading, Stars } from './ui'
import { Pagination } from '@/components/Pagination'
import { usePager } from '@/lib/usePager'

const FOLLOWING_PREVIEW = 10

/** "2 saat əvvəl" əvəzinə yığcam: "2s", "3g", "5h" (Letterboxd-dakı kimi sağda). */
function shortAgo(iso: string) {
  const mins = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 60000))
  if (mins < 60) return `${Math.max(1, mins)}dəq`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours}s`
  const days = Math.round(hours / 24)
  if (days < 7) return `${days}g`
  return `${Math.round(days / 7)}h`
}

/** Profil tabı: bu istifadəçinin və izlədiklərinin son fəaliyyəti cümlə kimi; sağda izlədikləri. */
export function ProfileActivity() {
  const { t } = useTranslation()
  const profile = useProfileContext()
  const activity = useUserActivity(profile.userName)
  const pager = usePager(activity, profile.userName)
  const items = pager.items

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-16">
      <section className="min-w-0">
        <SectionHeading>{t('profile.tabs.activity')}</SectionHeading>
        {activity.isError && <ErrorState message={errorMessage(activity.error, t)} />}
        {activity.isSuccess && items.length === 0 && <p className="text-sm text-muted-foreground">{t('profile.activityEmpty')}</p>}
        <ul className="flex flex-col">
          {items.map(r => {
            const date = longDate(new Date(r.createdAt))
            const verb = r.review ? 'reviewed' : r.rating !== null && r.rating !== undefined ? 'rated' : 'watched'
            const userUrl = `/u/${r.user.userName}`
            return (
              <li key={r.logId} className="flex items-start gap-3 border-b border-border px-2 py-3 text-[15px]">
                <Link to={userUrl} tabIndex={-1} aria-hidden className="shrink-0">
                  <Avatar name={r.user.displayName} src={r.user.avatarUrl} className="size-8" />
                </Link>
                <p className="min-w-0 flex-1 text-muted-foreground">
                  <Link to={userUrl} className="font-semibold text-foreground hover:text-brand">{r.user.displayName}</Link>{' '}
                  {t(`profile.activity.${verb}`)}{' '}
                  <Link to={r.review ? `/reviews/${r.logId}` : `/titles/${r.title.id}`} className="font-medium text-foreground hover:text-brand">{r.title.name}</Link>{' '}
                  {r.rating !== null && r.rating !== undefined && <Stars value={r.rating} className="text-muted-foreground" />}{' '}
                  <span className="text-muted-foreground/80">· {date}</span>
                </p>
                <time dateTime={r.createdAt} className="shrink-0 pt-0.5 text-xs text-muted-foreground/70">{shortAgo(r.createdAt)}</time>
              </li>
            )
          })}
        </ul>
        <Pagination page={pager.page} hasMore={pager.hasMore} disabled={pager.loading} onChange={pager.go} />
      </section>
      <aside><FollowingAvatars profile={profile} /></aside>
    </div>
  )
}

function FollowingAvatars({ profile }: { profile: ProfileDto }) {
  const { t } = useTranslation()
  const list = useFollowList(profile.userName, 'following')
  const people = (list.data?.pages[0]?.items ?? []).slice(0, FOLLOWING_PREVIEW)
  if (people.length === 0) return null
  return (
    <section>
      <SectionHeading action={<HeadingLink to={`/u/${profile.userName}/following`}>{profile.following}</HeadingLink>}>
        {t('profile.tabs.following')}
      </SectionHeading>
      <ul className="flex flex-wrap gap-2">
        {people.map(f => (
          <li key={f.user.userName}>
            <Link to={`/u/${f.user.userName}`} title={f.user.displayName}
              className={cn('block rounded-full ring-1 ring-border transition-shadow hover:ring-2 hover:ring-brand')}>
              <Avatar name={f.user.displayName} src={f.user.avatarUrl} className="size-12" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

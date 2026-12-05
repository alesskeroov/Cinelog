import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { errorMessage } from '@/api/problem'
import type { ProfileDto } from '@/api/types'
import { useFollowList, useUserRatings } from '@/api/users'
import { Avatar } from '@/components/Avatar'
import { ErrorState } from '@/components/ErrorState'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useProfileContext } from './profileContext'
import { HeadingLink, longDate, SectionHeading, Stars } from './ui'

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

/** Profil tabı: bu istifadəçinin son fəaliyyəti cümlə kimi; sağda izlədikləri. */
export function ProfileActivity() {
  const { t } = useTranslation()
  const profile = useProfileContext()
  const ratings = useUserRatings(profile.userName)
  const items = ratings.data?.pages.flatMap(p => p.items) ?? []

  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_18rem] lg:gap-16">
      <section className="min-w-0">
        <SectionHeading>{t('profile.tabs.activity')}</SectionHeading>
        {ratings.isError && <ErrorState message={errorMessage(ratings.error, t)} />}
        {ratings.isSuccess && items.length === 0 && <p className="text-sm text-muted-foreground">{t('profile.activityEmpty')}</p>}
        <ul className="flex flex-col">
          {items.map(r => {
            const date = longDate(new Date(r.loggedAt))
            const verb = r.review ? 'reviewed' : r.rating !== null ? 'rated' : 'watched'
            return (
              <li key={`${r.title.id}-${r.loggedAt}`} className="flex items-start gap-3 border-b border-border px-2 py-3 text-[15px]">
                <Avatar name={profile.displayName} src={profile.avatarUrl} className="size-8 shrink-0" />
                <p className="min-w-0 flex-1 text-muted-foreground">
                  <span className="font-semibold">{profile.displayName}</span>{' '}
                  {t(`profile.activity.${verb}`)}{' '}
                  <Link to={`/titles/${r.title.id}`} className="font-medium text-foreground hover:text-brand">{r.title.name}</Link>{' '}
                  {r.rating !== null && <Stars value={r.rating} className="text-muted-foreground" />}{' '}
                  <span className="text-muted-foreground/80">· {date}</span>
                </p>
                <time dateTime={r.loggedAt} className="shrink-0 pt-0.5 text-xs text-muted-foreground/70">{shortAgo(r.loggedAt)}</time>
              </li>
            )
          })}
        </ul>
        {ratings.hasNextPage && (
          <Button variant="ghost" className="mt-3 min-h-11" disabled={ratings.isFetchingNextPage}
            onClick={() => void ratings.fetchNextPage()}>{t('profile.more')}</Button>
        )}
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

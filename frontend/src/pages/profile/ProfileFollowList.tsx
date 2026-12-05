import { UserCheck, UserPlus } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { errorMessage } from '@/api/problem'
import type { FollowUserDto } from '@/api/types'
import { useFollowList, useToggleFollow } from '@/api/users'
import { Avatar } from '@/components/Avatar'
import { ErrorState } from '@/components/ErrorState'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'
import { useProfileContext } from './profileContext'
import { ProfileSubTabs } from './ProfileSubTabs'

export function ProfileFollowList({ kind }: { kind: 'followers' | 'following' }) {
  const { t } = useTranslation()
  const profile = useProfileContext()
  const list = useFollowList(profile.userName, kind)
  const items = list.data?.pages.flatMap(p => p.items) ?? []

  return (
    <section>
      <div className="mb-5">
        <ProfileSubTabs label={t('profile.tabs.followers')} items={[
          { to: `/u/${profile.userName}/followers`, label: t('profile.tabs.followers') },
          { to: `/u/${profile.userName}/following`, label: t('profile.tabs.following') },
        ]} />
      </div>
      {list.isError && <ErrorState message={errorMessage(list.error, t)} />}
      {list.isSuccess && items.length === 0 && (
        <p className="text-sm text-muted-foreground">{t(kind === 'followers' ? 'profile.followersEmpty' : 'profile.followingEmpty')}</p>
      )}
      <ul className="flex flex-col divide-y divide-border rounded-2xl border border-border bg-card">
        {items.map(f => <Row key={f.user.userName} item={f} />)}
      </ul>
      {list.hasNextPage && (
        <Button variant="ghost" className="mt-3 min-h-11" disabled={list.isFetchingNextPage}
          onClick={() => void list.fetchNextPage()}>{t('profile.more')}</Button>
      )}
    </section>
  )
}

function Row({ item }: { item: FollowUserDto }) {
  const { t } = useTranslation()
  const toggle = useToggleFollow(item.user.userName)
  return (
    <li className="flex items-center gap-3 p-3">
      <Avatar name={item.user.displayName} src={item.user.avatarUrl} />
      <div className="min-w-0 flex-1">
        <Link to={`/u/${item.user.userName}`} className="font-medium hover:underline">{item.user.displayName}</Link>
        <p className="truncate text-xs text-muted-foreground">@{item.user.userName}</p>
        {item.bio && <p className="mt-0.5 truncate text-xs text-muted-foreground">{item.bio}</p>}
      </div>
      {item.isFollowing !== null && (
        <Button size="sm" variant={item.isFollowing ? 'secondary' : 'default'} disabled={toggle.isPending}
          onClick={() => toggle.mutate(!item.isFollowing)}
          className={cn('min-h-9', !item.isFollowing && 'bg-brand text-brand-foreground hover:bg-brand/90')}>
          {item.isFollowing ? <UserCheck /> : <UserPlus />}
          {t(item.isFollowing ? 'profile.following_btn' : 'profile.follow')}
        </Button>
      )}
    </li>
  )
}

import { Check, Eye, Heart, LayoutGrid, Plus } from 'lucide-react'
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
import { SubTabs } from './ui'

const COLS = 'grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 sm:grid-cols-[minmax(0,1fr)_4.5rem_3.5rem_3.5rem_2.75rem]'

/** Profil tabı "Şəbəkə": izlədikləri / izləyiciləri cədvəli — hər birinin baxdığı, siyahı və bəyənmə sayı. */
export function ProfileFollowList({ kind }: { kind: 'followers' | 'following' }) {
  const { t } = useTranslation()
  const profile = useProfileContext()
  const list = useFollowList(profile.userName, kind)
  const items = list.data?.pages.flatMap(p => p.items) ?? []

  return (
    <section className="max-w-4xl">
      <div className="mb-0 border-b border-border pb-1.5">
        <SubTabs label={t('profile.tabs.network')} items={[
          { to: `/u/${profile.userName}/following`, label: t('profile.tabs.following') },
          { to: `/u/${profile.userName}/followers`, label: t('profile.tabs.followers') },
        ]} />
      </div>
      {list.isError && <ErrorState message={errorMessage(list.error, t)} />}
      {list.isSuccess && items.length === 0 && (
        <p className="mt-4 text-sm text-muted-foreground">{t(kind === 'followers' ? 'profile.followersEmpty' : 'profile.followingEmpty')}</p>
      )}
      {items.length > 0 && (
        <div className={cn(COLS, 'bg-card/60 px-2 py-2 text-[11px] tracking-[0.08em] text-muted-foreground uppercase')} aria-hidden>
          <span>{t('profile.networkCols.name')}</span>
          <span className="hidden text-center sm:block">{t('profile.networkCols.watched')}</span>
          <span className="hidden text-center sm:block">{t('profile.networkCols.lists')}</span>
          <span className="hidden text-center sm:block">{t('profile.networkCols.likes')}</span>
          <span />
        </div>
      )}
      <ul className="flex flex-col">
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
  const to = `/u/${item.user.userName}`
  return (
    <li className={cn(COLS, 'border-b border-border px-2 py-3')}>
      <div className="flex min-w-0 items-center gap-3">
        <Link to={to} tabIndex={-1} aria-hidden><Avatar name={item.user.displayName} src={item.user.avatarUrl} className="size-12" /></Link>
        <div className="min-w-0">
          <Link to={to} className="block truncate text-lg font-bold hover:text-brand">{item.user.displayName}</Link>
          <p className="truncate text-sm text-muted-foreground">
            {t('profile.networkLine', { followers: item.followers ?? 0, following: item.following ?? 0 })}
          </p>
        </div>
      </div>
      <Count icon={<Eye className="size-4 text-brand" />} value={item.watchedCount} label={t('profile.networkCols.watched')} />
      <Count icon={<LayoutGrid className="size-4 fill-current text-sky-400" />} value={item.listCount} label={t('profile.networkCols.lists')} />
      <Count icon={<Heart className="size-4 fill-current text-like" />} value={item.likeCount} label={t('profile.networkCols.likes')} />
      <span className="flex justify-end">
        {item.isFollowing !== null && (
          <button type="button" disabled={toggle.isPending} onClick={() => toggle.mutate(!item.isFollowing)}
            aria-label={t(item.isFollowing ? 'profile.unfollow' : 'profile.follow')}
            title={t(item.isFollowing ? 'profile.unfollow' : 'profile.follow')}
            className={cn('grid size-9 place-items-center rounded-full transition-colors disabled:opacity-60',
              item.isFollowing ? 'bg-brand text-brand-foreground hover:bg-brand/80' : 'bg-secondary text-foreground hover:bg-secondary/70')}>
            {item.isFollowing ? <Check className="size-5" strokeWidth={3} /> : <Plus className="size-5" />}
          </button>
        )}
      </span>
    </li>
  )
}

function Count({ icon, value, label }: { icon: React.ReactNode; value: number | undefined; label: string }) {
  return (
    <span className="hidden items-center justify-center gap-1.5 text-sm text-muted-foreground tabular-nums sm:flex" title={label}>
      {icon}{value ?? 0}
    </span>
  )
}

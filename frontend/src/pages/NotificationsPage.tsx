import { MessageCircle, UserPlus } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useMarkAllRead, useNotifications } from '@/api/notifications'
import { errorMessage } from '@/api/problem'
import type { NotificationDto } from '@/api/types'
import { useToggleFollow } from '@/api/users'
import { Avatar } from '@/components/Avatar'
import { timeAgo } from '@/components/chat/timeAgo'
import { ErrorState } from '@/components/ErrorState'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

/** Təzə siyahı gələndə (keşdən yox) bir dəfə hamısını oxunmuş et. Səhifə və başlıqdakı pəncərə ortaq istifadə edir. */
export function useMarkReadOnce(fresh: boolean) {
  const marked = useRef(false)
  const { mutate: markAll } = useMarkAllRead()
  useEffect(() => {
    if (!fresh || marked.current) return
    marked.current = true
    markAll()
  }, [fresh, markAll])
}

export function NotificationsPage() {
  const { t } = useTranslation()
  const list = useNotifications()
  const items = list.data?.pages.flatMap(p => p.items) ?? []
  useMarkReadOnce(list.isSuccess && !list.isFetching)

  return (
    <section className="mx-auto max-w-2xl">
      <h1 className="mb-6 text-2xl font-semibold">{t('notifications.title')}</h1>
      {list.isError && <ErrorState message={errorMessage(list.error, t)} />}
      {list.isSuccess && items.length === 0 && (
        <p className="text-sm text-muted-foreground">{t('notifications.empty')}</p>
      )}
      {items.length > 0 && (
        <ul className="flex flex-col divide-y divide-border rounded-2xl border border-border bg-card">
          {items.map(n => <NotificationRow key={n.id} item={n} />)}
        </ul>
      )}
      {list.hasNextPage && (
        <Button variant="ghost" className="mt-3 min-h-11" disabled={list.isFetchingNextPage}
          onClick={() => void list.fetchNextPage()}>{t('notifications.loadMore')}</Button>
      )}
    </section>
  )
}

export function NotificationRow({ item }: { item: NotificationDto }) {
  const { t } = useTranslation()
  const { actor } = item
  const name = actor.displayName ?? actor.userName
  const accepted = item.type === 'requestAccepted'

  return (
    <li className={cn('flex items-center gap-3 p-3', !item.isRead && 'bg-brand/5')}>
      <Link to={`/u/${actor.userName}`} className="shrink-0"><Avatar name={name} src={actor.avatarUrl} /></Link>
      <div className="min-w-0 flex-1 text-sm">
        {accepted && item.conversationId ? (
          <Link to={`/messages/${item.conversationId}`} className="hover:underline">
            <span className="font-medium">{name}</span> {t('notifications.requestAccepted')}
          </Link>
        ) : (
          <p>
            <Link to={`/u/${actor.userName}`} className="font-medium hover:underline">{name}</Link>{' '}
            {t('notifications.newFollower')}
          </p>
        )}
        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
          {!item.isRead && <span className="size-1.5 rounded-full bg-brand" aria-hidden />}
          {timeAgo(item.createdAt)}
        </p>
      </div>
      {accepted ? (
        <MessageCircle className="size-5 shrink-0 text-muted-foreground" aria-hidden />
      ) : (
        !actor.isFollowing && <FollowBack userName={actor.userName} />
      )}
    </li>
  )
}

function FollowBack({ userName }: { userName: string }) {
  const { t } = useTranslation()
  const toggle = useToggleFollow(userName)
  return (
    <Button size="sm" disabled={toggle.isPending} onClick={() => toggle.mutate(true)}
      className="min-h-9 bg-brand text-brand-foreground hover:bg-brand/90">
      <UserPlus />{t('notifications.followBack')}
    </Button>
  )
}

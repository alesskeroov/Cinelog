import { Clapperboard } from 'lucide-react'
import { useState } from 'react'
import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'
import { NavLink } from 'react-router'
import { useConversations, useCounts, type Box } from '@/api/conversations'
import { errorMessage } from '@/api/problem'
import type { ConversationDto } from '@/api/types'
import { Avatar } from '@/components/Avatar'
import { ErrorState } from '@/components/ErrorState'
import { useIsOnline } from '@/realtime/chatEvents'
import { cn } from '@/lib/utils'
import { timeAgo } from './timeAgo'

export function ConversationList() {
  const { t } = useTranslation()
  const [box, setBox] = useState<Box>('inbox')
  const conversations = useConversations(box)
  const counts = useCounts()
  const pending = counts.data?.pendingRequests ?? 0

  return (
    <div className="flex h-full flex-col">
      <h1 className="px-4 pt-4 pb-3 text-xl font-bold">{t('messages.title')}</h1>

      {/* "İndi aktivdir": onlayn olanlar (heç kim yoxdursa zolaq görünmür) */}
      {box === 'inbox' && conversations.data && (
        <ul aria-label={t('messages.activeNow')} className="flex gap-3 overflow-x-auto px-4 pb-3 empty:hidden">
          {conversations.data.filter(c => c.status === 'Active').map(c => <OnlineBubble key={c.id} conversation={c} />)}
        </ul>
      )}

      <div role="tablist" className="mx-3 mb-2 flex gap-1 rounded-xl bg-card p-1">
        {(['inbox', 'requests'] as const).map(b => (
          <button key={b} role="tab" type="button" aria-selected={box === b} onClick={() => setBox(b)}
            className={cn('flex min-h-9 flex-1 items-center justify-center gap-2 rounded-lg text-sm transition-colors',
              box === b ? 'bg-background font-semibold shadow-sm' : 'text-muted-foreground hover:text-foreground')}>
            {t(`messages.${b}`)}
            {b === 'requests' && pending > 0 && ' '}
            {b === 'requests' && pending > 0 && (
              <span className="rounded-full bg-brand px-1.5 text-xs font-semibold text-brand-foreground">{pending}</span>
            )}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto">
        {conversations.isError && <div className="p-3"><ErrorState message={errorMessage(conversations.error, t)} /></div>}
        {conversations.isSuccess && conversations.data.length === 0 && (
          <p className="p-4 text-sm text-muted-foreground">{t(box === 'inbox' ? 'messages.empty' : 'messages.requestsEmpty')}</p>
        )}
        <ul className="flex flex-col gap-0.5 px-2 pb-2">
          {conversations.data?.map(c => <li key={c.id}><Item conversation={c} /></li>)}
        </ul>
      </div>
    </div>
  )
}

/** Önizləmə mətni: silinmiş → "Bu mesaj silindi"; film adı ayrıca nişanda göstərilir. */
function previewText(m: NonNullable<ConversationDto['lastMessage']>, t: TFunction): string {
  if (m.isDeleted) return t('messages.deleted')
  return m.body
}

function OnlineBubble({ conversation: c }: { conversation: ConversationDto }) {
  const online = useIsOnline(c.other.userName, c.otherOnline)
  if (!online) return null
  return (
    <li className="shrink-0">
      <NavLink to={`/messages/${c.id}`} className="flex w-14 flex-col items-center gap-1 text-[11px] text-muted-foreground hover:text-foreground">
        <span className="relative">
          <Avatar name={c.other.displayName} src={c.other.avatarUrl} className="size-14 text-xl" />
          <span className="absolute right-0.5 bottom-0.5 size-3.5 rounded-full border-2 border-background bg-green-500" />
        </span>
        <span className="w-full truncate text-center">{c.other.displayName}</span>
      </NavLink>
    </li>
  )
}

function Item({ conversation: c }: { conversation: ConversationDto }) {
  const { t } = useTranslation()
  const waiting = c.status === 'Request' && c.isInitiator
  const online = useIsOnline(c.other.userName, c.otherOnline) && c.status === 'Active'
  const last = c.lastMessage
  const film = last && !last.isDeleted ? last.titleName : null
  const unread = c.unread > 0

  return (
    <NavLink to={`/messages/${c.id}`} className={({ isActive }) => cn(
      'flex items-center gap-3 rounded-xl px-2.5 py-2.5 transition-colors hover:bg-card',
      isActive && 'bg-brand/10 shadow-[inset_3px_0_0_var(--brand)] hover:bg-brand/15')}>
      <span className="relative shrink-0">
        <Avatar name={c.other.displayName} src={c.other.avatarUrl} className="size-13 text-lg" />
        {online && <span className="absolute right-0 bottom-0 size-3.5 rounded-full border-2 border-background bg-green-500" />}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <span className={cn('truncate', unread ? 'font-semibold' : 'font-medium')}>{c.other.displayName}</span>
          <span className={cn('ml-auto shrink-0 text-xs', unread ? 'font-medium text-brand' : 'text-muted-foreground')}>{timeAgo(c.lastMessageAt)}</span>
        </div>
        <p className={cn('mt-0.5 flex min-w-0 items-center gap-1 text-sm', unread ? 'font-medium text-foreground' : 'text-muted-foreground')}>
          {waiting && <span className="shrink-0 text-brand">{t('messages.waiting')} ·</span>}
          {last?.isMine && <span className="shrink-0">{t('messages.you').trim()}</span>}
          {film && (
            <span className="inline-flex max-w-[60%] shrink-0 items-center gap-1 rounded-md bg-brand/12 px-1.5 py-px text-xs font-medium text-brand">
              <Clapperboard className="size-3 shrink-0" aria-hidden /><span className="truncate">{film}</span>
            </span>
          )}
          {last && <span className="truncate">{previewText(last, t)}</span>}
        </p>
      </div>
      {unread && (
        <span className="min-w-5 shrink-0 rounded-full bg-brand px-1.5 text-center text-xs leading-5 font-semibold text-brand-foreground">{c.unread}</span>
      )}
    </NavLink>
  )
}

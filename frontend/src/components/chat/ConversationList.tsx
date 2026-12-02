import { useState } from 'react'
import type { TFunction } from 'i18next'
import { useTranslation } from 'react-i18next'
import { NavLink } from 'react-router'
import { useConversations, useCounts, type Box } from '@/api/conversations'
import { errorMessage } from '@/api/problem'
import type { ConversationDto } from '@/api/types'
import { Avatar } from '@/components/Avatar'
import { ErrorState } from '@/components/ErrorState'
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
      <div role="tablist" className="flex gap-1 border-b border-border p-2">
        {(['inbox', 'requests'] as const).map(b => (
          <button key={b} role="tab" type="button" aria-selected={box === b} onClick={() => setBox(b)}
            className={cn('flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg text-sm',
              box === b ? 'bg-card font-medium' : 'text-muted-foreground hover:text-foreground')}>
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
        <ul>
          {conversations.data?.map(c => <li key={c.id}><Item conversation={c} /></li>)}
        </ul>
      </div>
    </div>
  )
}

/** Önizləmə: silinmiş → "Bu mesaj silindi"; film → "🎬 Ad" (mətn varsa yanında). */
function previewText(m: NonNullable<ConversationDto['lastMessage']>, t: TFunction): string {
  if (m.isDeleted) return t('messages.deleted')
  if (m.titleName) return m.body ? `🎬 ${m.titleName} · ${m.body}` : `🎬 ${m.titleName}`
  return m.body
}

function Item({ conversation: c }: { conversation: ConversationDto }) {
  const { t } = useTranslation()
  const waiting = c.status === 'Request' && c.isInitiator
  const preview = c.lastMessage ? `${c.lastMessage.isMine ? t('messages.you') : ''}${previewText(c.lastMessage, t)}` : ''

  return (
    <NavLink to={`/messages/${c.id}`} className={({ isActive }) => cn(
      'flex items-center gap-3 border-b border-border/60 px-3 py-3 hover:bg-card', isActive && 'bg-card')}>
      <Avatar name={c.other.displayName} src={c.other.avatarUrl} />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <span className="truncate font-medium">{c.other.displayName}</span>
          <span className="ml-auto shrink-0 text-xs text-muted-foreground">{timeAgo(c.lastMessageAt)}</span>
        </div>
        <p className={cn('truncate text-sm', c.unread > 0 ? 'font-medium text-foreground' : 'text-muted-foreground')}>
          {waiting ? <span className="text-brand">{t('messages.waiting')} · </span> : null}{preview}
        </p>
      </div>
      {c.unread > 0 && (
        <span className="rounded-full bg-brand px-1.5 text-xs font-semibold text-brand-foreground">{c.unread}</span>
      )}
    </NavLink>
  )
}

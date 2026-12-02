import { ArrowLeft, SendHorizontal } from 'lucide-react'
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate } from 'react-router'
import { useConversation, useDeclineRequest, useMarkRead, useMessages, useSendMessage } from '@/api/conversations'
import { errorMessage } from '@/api/problem'
import { Avatar } from '@/components/Avatar'
import { ErrorState } from '@/components/ErrorState'
import { UserActionsMenu } from '@/components/UserActionsMenu'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { cn } from '@/lib/utils'
import { timeAgo } from './timeAgo'

export function ConversationView({ id }: { id: string }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const conversation = useConversation(id)
  const messages = useMessages(id)
  const send = useSendMessage(id)
  const markRead = useMarkRead(id)
  const decline = useDeclineRequest()
  const [text, setText] = useState('')
  const bottom = useRef<HTMLDivElement>(null)

  const list = messages.data?.pages.flat()
  const count = list?.length ?? 0
  const markReadNow = markRead.mutate
  // Açılanda və yeni mesaj gələndə: oxunmuş say və aşağı sürüşdür
  useEffect(() => {
    if (count === 0 && !messages.isSuccess) return
    markReadNow()
    bottom.current?.scrollIntoView?.({ block: 'end' })
  }, [id, count, messages.isSuccess, markReadNow])

  if (conversation.isError) return <div className="p-4"><ErrorState message={errorMessage(conversation.error, t)} /></div>
  if (!conversation.data) return <p className="p-4 text-sm text-muted-foreground">{t('common.loading')}</p>

  const c = conversation.data
  const incomingRequest = c.status === 'Request' && !c.isInitiator
  const outgoingRequest = c.status === 'Request' && c.isInitiator
  const locked = outgoingRequest && (c.requestMessagesLeft ?? 0) <= 0

  const submit = (e?: FormEvent) => {
    e?.preventDefault()
    const body = text.trim()
    if (!body || send.isPending || locked) return
    send.mutate({ body }, { onSuccess: () => setText('') })
  }

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {   // Enter göndərir, Shift+Enter yeni sətir
      e.preventDefault()
      submit()
    }
  }

  return (
    <div className="flex h-full flex-col">
      <header className="flex items-center gap-3 border-b border-border px-3 py-2">
        <Link to="/messages" className="flex size-10 items-center justify-center rounded-lg hover:bg-card md:hidden" aria-label={t('messages.back')}>
          <ArrowLeft className="size-5" />
        </Link>
        <Avatar name={c.other.displayName} src={c.other.avatarUrl} size="sm" />
        <Link to={`/u/${c.other.userName}`} className="min-w-0 flex-1 truncate font-medium hover:underline">{c.other.displayName}</Link>
        <UserActionsMenu userName={c.other.userName} displayName={c.other.displayName} conversationId={c.id} />
      </header>

      <div className="flex-1 overflow-y-auto px-3 py-4">
        {messages.isError && <ErrorState message={errorMessage(messages.error, t)} />}
        <ul className="flex flex-col gap-2">
          {list?.map(m => (
            <li key={m.id} className={cn('flex', m.isMine ? 'justify-end' : 'justify-start')}>
              <div className={cn('max-w-[80%] rounded-2xl px-3 py-2 text-sm whitespace-pre-line break-words',
                m.isMine ? 'rounded-br-md bg-brand text-brand-foreground' : 'rounded-bl-md bg-card')}>
                <p>{m.body}</p>
                <span className={cn('mt-1 block text-[10px]', m.isMine ? 'text-brand-foreground/70' : 'text-muted-foreground')}>
                  {timeAgo(m.sentAt)}
                </span>
              </div>
            </li>
          ))}
        </ul>
        <div ref={bottom} />
      </div>

      {incomingRequest && (
        <div className="flex flex-wrap items-center gap-3 border-t border-border bg-card/60 px-3 py-3 text-sm">
          <p className="flex-1">{t('messages.requestIncoming', { name: c.other.displayName })}</p>
          <Button variant="ghost" className="min-h-10 text-destructive" disabled={decline.isPending}
            onClick={() => decline.mutate(c.id, { onSuccess: () => navigate('/messages', { replace: true }) })}>
            {t('messages.decline')}
          </Button>
        </div>
      )}
      {outgoingRequest && (
        <p className="border-t border-border px-3 py-2 text-xs text-muted-foreground">
          <span>{t('messages.requestOutgoing', { count: c.requestMessagesLeft ?? 0 })}</span>
          {locked && <span className="block">{t('messages.requestLimit')}</span>}
        </p>
      )}

      <form onSubmit={submit} className="flex items-end gap-2 border-t border-border p-3">
        <Textarea aria-label={t('messages.input')} placeholder={t('messages.placeholder')} value={text} rows={1}
          maxLength={2000} disabled={locked} onChange={e => setText(e.target.value)} onKeyDown={onKeyDown}
          className="max-h-32 min-h-11 resize-none" />
        <Button type="submit" size="icon" aria-label={t('messages.send')} disabled={!text.trim() || send.isPending || locked}
          className="size-11 shrink-0 bg-brand text-brand-foreground hover:bg-brand/90">
          <SendHorizontal />
        </Button>
      </form>
      {send.isError && <p role="alert" className="px-3 pb-2 text-xs text-destructive">{errorMessage(send.error, t)}</p>}
    </div>
  )
}

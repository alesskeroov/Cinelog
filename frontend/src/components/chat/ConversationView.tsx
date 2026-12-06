import { ArrowDown, Clapperboard, SendHorizontal, X } from 'lucide-react'
import { Fragment, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import {
  useConversation, useDeclineRequest, useDeleteMessage, useEditMessage, useMarkRead, useMessages, useSendMessage,
} from '@/api/conversations'
import { errorMessage } from '@/api/problem'
import type { MessageDto } from '@/api/types'
import { useAuth } from '@/auth/useAuth'
import { backdropUrl } from '@/lib/tmdbImage'
import { ErrorState } from '@/components/ErrorState'
import { Poster } from '@/components/Poster'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { useIsTyping } from '@/realtime/chatEvents'
import { useTypingNotifier } from '@/realtime/chatConnection'
import { ChatHeader } from './ChatHeader'
import { DaySeparator, TypingBubble, UnreadLine } from './ChatMarkers'
import { sameDay } from './dayLabel'
import { FilmCard } from './FilmCard'
import { FilmPickerDialog, type PickedTitle } from './FilmPickerDialog'
import { MessageBubble } from './MessageBubble'
import { useChatScroll } from './useChatScroll'
import { useChatWallpaper } from './chatWallpaper'
import { WallpaperDialog } from './WallpaperDialog'

export function ConversationView({ id }: { id: string }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const conversation = useConversation(id)
  const messages = useMessages(id)
  const send = useSendMessage(id)
  const edit = useEditMessage(id)
  const remove = useDeleteMessage(id)
  const markRead = useMarkRead(id)
  const decline = useDeclineRequest()
  const notifyTyping = useTypingNotifier()
  const otherTyping = useIsTyping(id)
  const [text, setText] = useState('')
  const [editing, setEditing] = useState<MessageDto | null>(null)
  const [film, setFilm] = useState<PickedTitle | null>(null)
  const [picking, setPicking] = useState(false)
  const { user } = useAuth()
  const [wallpaper, setWallpaper] = useChatWallpaper(user?.userName, id)
  const [choosingWallpaper, setChoosingWallpaper] = useState(false)
  const input = useRef<HTMLTextAreaElement>(null)

  const list = messages.data?.pages.flat() ?? []
  const last = list.at(-1)
  const { ref: scrollRef, onScroll, hasNew, scrollToBottom } = useChatScroll(list[0]?.id, last?.id, last?.isMine)

  // "Oxunmamışlar" xətti: açılış anındakı oxunma vaxtı bir dəfə yadda saxlanılır (sonrakı "oxundu" onu dəyişmir)
  const [readMark, setReadMark] = useState<string | null | undefined>(undefined)
  if (readMark === undefined && conversation.data) setReadMark(conversation.data.myLastReadAt)

  const markReadNow = markRead.mutate
  useEffect(() => {
    if (messages.isSuccess) markReadNow()
  }, [id, list.length, messages.isSuccess, markReadNow])

  // Redaktə başlayanda fokus input-a (menyu bağlandıqdan sonra; mətnin sonuna)
  useEffect(() => {
    const el = input.current
    if (!editing || !el) return
    const frame = requestAnimationFrame(() => {
      el.focus()
      el.setSelectionRange(el.value.length, el.value.length)
    })
    return () => cancelAnimationFrame(frame)
  }, [editing])

  // Yuxarı çatanda köhnə mesajları yüklə
  const top = useRef<HTMLLIElement>(null)
  const { hasPreviousPage, isFetchingPreviousPage, fetchPreviousPage } = messages
  useEffect(() => {
    const el = top.current
    if (!el || !hasPreviousPage || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !isFetchingPreviousPage) void fetchPreviousPage()
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [hasPreviousPage, isFetchingPreviousPage, fetchPreviousPage])

  if (conversation.isError) return <div className="p-4"><ErrorState message={errorMessage(conversation.error, t)} /></div>
  if (!conversation.data) return <p className="p-4 text-sm text-muted-foreground">{t('common.loading')}</p>

  const c = conversation.data
  const incomingRequest = c.status === 'Request' && !c.isInitiator
  const outgoingRequest = c.status === 'Request' && c.isInitiator
  const locked = !editing && outgoingRequest && (c.requestMessagesLeft ?? 0) <= 0

  const unreadFrom = list.findIndex(m => !m.isMine && (readMark == null || Date.parse(m.sentAt) > Date.parse(readMark)))
  const unreadCount = unreadFrom < 0 ? 0 : list.slice(unreadFrom).filter(m => !m.isMine).length

  const startEdit = (m: MessageDto) => {
    setEditing(m)
    setText(m.body)
  }
  const cancelEdit = () => {
    setEditing(null)
    setText('')
  }

  const submit = (e?: FormEvent) => {
    e?.preventDefault()
    const body = text.trim()
    if (editing) {
      if (edit.isPending || (!body && !editing.title)) return
      edit.mutate({ messageId: editing.id, body }, { onSuccess: cancelEdit })
      return
    }
    if ((!body && !film) || send.isPending || locked) return
    send.mutate(film ? { ...(body && { body }), titleId: film.id } : { body }, {
      onSuccess: () => {
        setText('')
        setFilm(null)
      },
    })
  }

  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {   // Enter göndərir, Shift+Enter yeni sətir
      e.preventDefault()
      submit()
    } else if (e.key === 'Escape' && editing) cancelEdit()
  }

  const onChange = (value: string) => {
    setText(value)
    if (value.trim() && c.status === 'Active' && !editing) notifyTyping(id)
  }

  const error = send.error ?? edit.error ?? remove.error
  const wallpaperSrc = backdropUrl(wallpaper?.path)

  // Ardıcıl mesajlar (eyni adam, eyni gün, araya "oxunmamış" xətti düşmür) bir qrup kimi birləşir
  const joins = (a: MessageDto | undefined, b: MessageDto | undefined, bIndex: number) =>
    !!a && !!b && a.isMine === b.isMine && sameDay(a.sentAt, b.sentAt) && bIndex !== unreadFrom

  return (
    <div className="relative isolate flex h-full flex-col">
      {/* Fon: seçilmiş filmin kadrı, mesajlar oxunaqlı qalsın deyə səhifə rəngi ilə örtülür */}
      {wallpaperSrc ? (
        <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden">
          <img src={wallpaperSrc} alt="" className="size-full scale-105 object-cover blur-[2px]" />
          <div className="absolute inset-0"
            style={{ background: 'linear-gradient(to bottom, color-mix(in oklab, var(--background) 78%, transparent), color-mix(in oklab, var(--background) 88%, transparent))' }} />
        </div>
      ) : (
        <div aria-hidden className="absolute inset-0 -z-10"
          style={{ background: 'radial-gradient(ellipse at top, color-mix(in oklab, var(--brand) 7%, transparent), transparent 60%)' }} />
      )}

      <ChatHeader conversation={c} onWallpaper={user ? () => setChoosingWallpaper(true) : undefined} />

      <div className="relative min-h-0 flex-1">
        <div ref={scrollRef} onScroll={onScroll} className="h-full overflow-y-auto px-2.5 py-3 md:px-[6%] md:py-4">
          {messages.isError && <ErrorState message={errorMessage(messages.error, t)} />}
          <ul className="flex flex-col">
            <li ref={top} aria-hidden className="h-px" />
            {isFetchingPreviousPage && <li className="text-center text-xs text-muted-foreground">{t('common.loading')}</li>}
            {list.map((m, i) => (
              <Fragment key={m.id}>
                {(i === 0 || !sameDay(list[i - 1].sentAt, m.sentAt)) && <DaySeparator iso={m.sentAt} />}
                {i === unreadFrom && <UnreadLine count={unreadCount} />}
                <MessageBubble message={m} joinPrev={joins(list[i - 1], m, i)} joinNext={joins(m, list[i + 1], i + 1)} onEdit={startEdit} onDelete={msg => remove.mutate(msg.id)}
                  attachment={m.title && (
                    <FilmCard title={m.title} isMine={m.isMine} senderName={m.isMine ? t('messages.me') : c.other.displayName} />
                  )} />
              </Fragment>
            ))}
            {otherTyping && c.status === 'Active' && <TypingBubble />}
          </ul>
        </div>
        {hasNew && (
          <Button size="sm" onClick={scrollToBottom}
            className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-brand text-brand-foreground shadow-lg hover:bg-brand/90">
            <ArrowDown />{t('messages.newMessages')}
          </Button>
        )}
      </div>

      {incomingRequest && (
        <div className="flex flex-wrap items-center gap-3 border-t border-border bg-background/80 backdrop-blur-md px-3 py-3 text-sm">
          <p className="flex-1">{t('messages.requestIncoming', { name: c.other.displayName })}</p>
          <Button variant="ghost" className="min-h-10 text-destructive" disabled={decline.isPending}
            onClick={() => decline.mutate(c.id, { onSuccess: () => navigate('/messages', { replace: true }) })}>
            {t('messages.decline')}
          </Button>
        </div>
      )}
      {outgoingRequest && (
        <p className="border-t border-border bg-background/80 px-3 py-2 text-xs text-muted-foreground backdrop-blur-md">
          <span>{t('messages.requestOutgoing', { count: c.requestMessagesLeft ?? 0 })}</span>
          {locked && <span className="block">{t('messages.requestLimit')}</span>}
        </p>
      )}

      {editing && (
        <div className="flex items-center gap-2 border-t border-border bg-background/80 backdrop-blur-md px-3 py-1.5 text-xs">
          <span className="font-medium text-brand">{t('messages.editing')}</span>
          <span className="min-w-0 flex-1 truncate text-muted-foreground">{editing.body}</span>
          <button type="button" onClick={cancelEdit} aria-label={t('messages.cancelEdit')}
            className="flex size-7 items-center justify-center rounded-full hover:bg-card"><X className="size-4" /></button>
        </div>
      )}

      {film && !editing && (
        <div aria-label={t('messages.selectedFilm')} className="flex items-center gap-2 border-t border-border bg-background/80 backdrop-blur-md px-3 py-1.5 text-sm">
          <Poster path={film.posterPath} name={film.name} year={film.releaseYear} className="w-7 shrink-0" />
          <span className="min-w-0 flex-1 truncate">{film.name}{film.releaseYear ? ` (${film.releaseYear})` : ''}</span>
          <button type="button" onClick={() => setFilm(null)} aria-label={t('messages.removeFilm')}
            className="flex size-7 items-center justify-center rounded-full hover:bg-card"><X className="size-4" /></button>
        </div>
      )}

      <form onSubmit={submit} className="mx-2 mt-1.5 mb-[max(0.5rem,env(safe-area-inset-bottom))] flex items-end gap-0.5 rounded-[1.25rem] border border-border bg-card/85 p-1 backdrop-blur-md md:mx-[6%] md:mb-3">
        {!editing && user && (
          <Button type="button" variant="ghost" size="icon" aria-label={t('messages.shareFilm')} disabled={locked}
            onClick={() => setPicking(true)} className="size-9 shrink-0 rounded-full text-brand hover:bg-background/60">
            <Clapperboard />
          </Button>
        )}
        <Textarea ref={input} aria-label={t('messages.input')} placeholder={t('messages.placeholder')} value={text} rows={1}
          maxLength={2000} disabled={locked} onChange={e => onChange(e.target.value)} onKeyDown={onKeyDown}
          className="max-h-32 min-h-9 resize-none border-0 bg-transparent px-1.5 py-2 text-[15px] shadow-none focus-visible:ring-0 md:text-sm dark:bg-transparent" />
        <Button type="submit" size="icon" aria-label={t('messages.send')}
          disabled={(!text.trim() && !(editing ? editing.title : film)) || send.isPending || edit.isPending || locked}
          className="size-9 shrink-0 rounded-full bg-brand text-brand-foreground hover:bg-brand/90">
          <SendHorizontal />
        </Button>
      </form>
      {error && <p role="alert" className="px-3 pb-2 text-xs text-destructive">{errorMessage(error, t)}</p>}
      {user && (
        <WallpaperDialog userName={user.userName} open={choosingWallpaper} onOpenChange={setChoosingWallpaper}
          value={wallpaper} onPick={setWallpaper} />
      )}
      {user && (
        <FilmPickerDialog userName={user.userName} open={picking} onOpenChange={setPicking}
          onPick={title => { setFilm(title); setPicking(false); input.current?.focus() }} />
      )}
    </div>
  )
}

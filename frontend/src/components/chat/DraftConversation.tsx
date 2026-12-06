import { ArrowLeft, SendHorizontal } from 'lucide-react'
import { useState, type FormEvent, type KeyboardEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useNavigate } from 'react-router'
import { useStartConversation } from '@/api/conversations'
import { errorMessage } from '@/api/problem'
import { useProfile } from '@/api/users'
import { Avatar } from '@/components/Avatar'
import { ErrorState } from '@/components/ErrorState'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'

/**
 * Hələ yazışma olmayan adamla boş söhbət ekranı (Instagram kimi): pəncərə əvəzinə birbaşa mesajlar bölməsində açılır.
 * İlk mesaj göndəriləndə yazışma yaranır və əsl söhbətə keçilir — orada sorğu limiti (3 mesaj) işləyir.
 */
export function DraftConversation({ userName }: { userName: string }) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const profile = useProfile(userName)
  const start = useStartConversation()
  const [text, setText] = useState('')

  if (profile.isError) return <div className="p-4"><ErrorState message={errorMessage(profile.error, t)} /></div>
  if (!profile.data) return <p className="p-4 text-sm text-muted-foreground">{t('common.loading')}</p>
  const p = profile.data
  // Yazışma artıq varsa (və ya yazmaq olmursa) boş ekran lazım deyil
  if (p.conversationId) return <Navigate to={`/messages/${p.conversationId}`} replace />
  if (!p.canMessage) return <Navigate to={`/u/${p.userName}`} replace />

  const submit = (e?: FormEvent) => {
    e?.preventDefault()
    const body = text.trim()
    if (!body || start.isPending) return
    start.mutate({ userName: p.userName, body }, { onSuccess: c => navigate(`/messages/${c.id}`, { replace: true }) })
  }
  const onKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      submit()
    }
  }

  return (
    <div className="relative isolate flex h-full flex-col">
      <div aria-hidden className="absolute inset-0 -z-10"
        style={{ background: 'radial-gradient(ellipse at top, color-mix(in oklab, var(--brand) 7%, transparent), transparent 60%)' }} />

      <header className="relative z-10 border-b border-border/70 bg-background/75 backdrop-blur-md">
        <div className="flex items-center gap-2 px-1.5 py-1.5 md:gap-3 md:px-4 md:py-2.5">
          <Link to="/messages" className="flex size-9 shrink-0 items-center justify-center rounded-full hover:bg-card md:hidden" aria-label={t('messages.back')}>
            <ArrowLeft className="size-5" />
          </Link>
          <Avatar name={p.displayName} src={p.avatarUrl} className="size-9 text-sm md:size-10 md:text-base" />
          <Link to={`/u/${p.userName}`} className="min-w-0 flex-1 truncate text-[15px] font-semibold hover:underline">{p.displayName}</Link>
        </div>
      </header>

      {/* Boş söhbət: kimə yazdığın və sorğu qaydası */}
      <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-2 overflow-y-auto px-6 text-center">
        <Avatar name={p.displayName} src={p.avatarUrl} size="lg" />
        <p className="mt-1 text-lg font-semibold">{p.displayName}</p>
        <p className="text-sm text-muted-foreground">@{p.userName}</p>
        <p className="mt-2 max-w-xs text-sm text-muted-foreground">{t('messages.startHint')}</p>
      </div>

      <form onSubmit={submit} className="mx-2 mt-1.5 mb-[max(0.5rem,env(safe-area-inset-bottom))] flex items-end gap-0.5 rounded-[1.25rem] border border-border bg-card/85 p-1 pl-2 backdrop-blur-md md:mx-[6%] md:mb-3">
        <Textarea aria-label={t('messages.input')} placeholder={t('messages.startPlaceholder')} value={text} rows={1} autoFocus
          maxLength={2000} onChange={e => setText(e.target.value)} onKeyDown={onKeyDown}
          className="max-h-32 min-h-9 resize-none border-0 bg-transparent px-1.5 py-2 text-[15px] shadow-none focus-visible:ring-0 md:text-sm dark:bg-transparent" />
        <Button type="submit" size="icon" aria-label={t('messages.send')} disabled={!text.trim() || start.isPending}
          className="size-9 shrink-0 rounded-full bg-brand text-brand-foreground hover:bg-brand/90">
          <SendHorizontal />
        </Button>
      </form>
      {start.isError && <p role="alert" className="px-3 pb-2 text-xs text-destructive">{errorMessage(start.error, t)}</p>}
    </div>
  )
}

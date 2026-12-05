import { ArrowLeft, ImageIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useConversationMatch } from '@/api/conversations'
import type { ConversationDto } from '@/api/types'
import { Avatar } from '@/components/Avatar'
import { UserActionsMenu } from '@/components/UserActionsMenu'
import { posterUrl } from '@/lib/tmdbImage'
import { useIsOnline, useIsTyping } from '@/realtime/chatEvents'

/** Başlıq: avatar + onlayn nöqtəsi, ad, "onlayn"/"yazır…", uyğunluq nişanı, ⋯ və ortaq filmlər zolağı. */
export function ChatHeader({ conversation: c, onWallpaper }: { conversation: ConversationDto; onWallpaper?: () => void }) {
  const { t } = useTranslation()
  const match = useConversationMatch(c.id)
  const active = c.status === 'Active'
  const typing = useIsTyping(c.id) && active
  const online = useIsOnline(c.other.userName, c.otherOnline) && active
  const m = match.data
  const extra = m ? m.sharedCount - m.titles.length : 0

  return (
    <header className="relative z-10 border-b border-border/70 bg-background/75 backdrop-blur-md">
      <div className="flex items-center gap-3 px-3 py-2.5 md:px-4">
        <Link to="/messages" className="flex size-10 items-center justify-center rounded-lg hover:bg-card md:hidden" aria-label={t('messages.back')}>
          <ArrowLeft className="size-5" />
        </Link>
        <span className="relative">
          <Avatar name={c.other.displayName} src={c.other.avatarUrl} className="size-10 text-base" />
          {online && <span className="absolute right-0 bottom-0 size-2.5 rounded-full border-2 border-background bg-green-500" />}
        </span>
        <div className="min-w-0 flex-1 leading-tight">
          <Link to={`/u/${c.other.userName}`} className="block truncate font-medium hover:underline">{c.other.displayName}</Link>
          {typing ? <p className="text-xs text-brand">{t('messages.typing')}</p>
            : online ? <p className="text-xs text-muted-foreground">{t('messages.online')}</p> : null}
        </div>
        {m?.percent != null && (
          <span className="shrink-0 rounded-full border border-brand/50 px-2 py-0.5 text-xs font-semibold text-brand">
            {t('messages.match', { percent: m.percent })}
          </span>
        )}
        {onWallpaper && (
          <button type="button" onClick={onWallpaper} aria-label={t('messages.wallpaper')} title={t('messages.wallpaper')}
            className="flex size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-card hover:text-foreground">
            <ImageIcon className="size-[18px]" />
          </button>
        )}
        <UserActionsMenu userName={c.other.userName} displayName={c.other.displayName} conversationId={c.id} />
      </div>

      {m && m.titles.length > 0 && (
        <div className="flex items-center gap-1.5 px-3 pb-2 md:px-4">
          <span className="mr-1 text-xs text-muted-foreground">{t('messages.shared')}</span>
          {m.titles.map(title => (
            <Link key={title.id} to={`/titles/${title.id}`} title={title.name} aria-label={title.name}
              className="block h-9 w-6 shrink-0 overflow-hidden rounded-sm bg-accent hover:ring-2 hover:ring-brand">
              {posterUrl(title.posterPath) && <img src={posterUrl(title.posterPath)!} alt="" className="size-full object-cover" />}
            </Link>
          ))}
          {extra > 0 && <span className="text-xs text-muted-foreground">+{extra}</span>}
        </div>
      )}
    </header>
  )
}

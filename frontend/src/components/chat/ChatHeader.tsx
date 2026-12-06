import { ArrowLeft, ChevronDown, ChevronRight, ImageIcon } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useConversationMatch } from '@/api/conversations'
import type { ConversationDto } from '@/api/types'
import { useProfile } from '@/api/users'
import { Avatar } from '@/components/Avatar'
import { SharedFilmsPanel, TasteVerdict } from '@/components/match/TasteVerdict'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { UserActionsMenu } from '@/components/UserActionsMenu'
import { DropdownMenuItem } from '@/components/ui/dropdown-menu'
import { posterUrl } from '@/lib/tmdbImage'
import { useIsOnline, useIsTyping } from '@/realtime/chatEvents'

const SHARED_KEY = 'cinelog.chat.sharedOpen'

/**
 * Başlıq: avatar + onlayn nöqtəsi, ad, "onlayn"/"yazır…", uyğunluq nişanı, ⋯.
 * Zolağa basanda zövq verdikti dialoqda açılır, oradan bütün ortaq filmlərin siyahısına keçmək olur.
 * Ortaq filmlər zolağı yer tutmasın deyə bağlıdır — uyğunluq nişanına basanda açılır (seçim yadda qalır).
 */
export function ChatHeader({ conversation: c, onWallpaper }: { conversation: ConversationDto; onWallpaper?: () => void }) {
  const { t } = useTranslation()
  const match = useConversationMatch(c.id)
  const active = c.status === 'Active'
  const typing = useIsTyping(c.id) && active
  const online = useIsOnline(c.other.userName, c.otherOnline) && active
  const m = match.data
  const extra = m ? m.sharedCount - m.titles.length : 0
  const hasShared = !!m && m.titles.length > 0
  const [sharedOpen, setSharedOpen] = useState(() => localStorage.getItem(SHARED_KEY) === '1')
  const [verdictOpen, setVerdictOpen] = useState(false)
  const toggleShared = () => setSharedOpen(open => {
    localStorage.setItem(SHARED_KEY, open ? '0' : '1')
    return !open
  })

  return (
    <header className="relative z-10 border-b border-border/70 bg-background/75 backdrop-blur-md">
      <div className="flex items-center gap-2 px-1.5 py-1.5 md:gap-3 md:px-4 md:py-2.5">
        <Link to="/messages" className="flex size-9 shrink-0 items-center justify-center rounded-full hover:bg-card md:hidden" aria-label={t('messages.back')}>
          <ArrowLeft className="size-5" />
        </Link>
        <span className="relative shrink-0">
          <Avatar name={c.other.displayName} src={c.other.avatarUrl} className="size-9 text-sm md:size-10 md:text-base" />
          {online && <span className="absolute right-0 bottom-0 size-2.5 rounded-full border-2 border-background bg-green-500" />}
        </span>
        <div className="min-w-0 flex-1 leading-tight">
          <Link to={`/u/${c.other.userName}`} className="block truncate text-[15px] font-semibold hover:underline">{c.other.displayName}</Link>
          {typing ? <p className="text-[11px] text-brand">{t('messages.typing')}</p>
            : online ? <p className="text-[11px] text-muted-foreground">{t('messages.online')}</p> : null}
        </div>
        {(m?.percent != null || hasShared) && (
          <button type="button" onClick={hasShared ? toggleShared : undefined} disabled={!hasShared}
            aria-expanded={hasShared ? sharedOpen : undefined} aria-label={hasShared ? t('messages.sharedToggle') : undefined}
            className="inline-flex shrink-0 items-center gap-0.5 rounded-full bg-brand/12 px-2 py-1 text-[11px] font-semibold text-brand enabled:active:bg-brand/20">
            {m?.percent != null ? t('messages.match', { percent: m.percent }) : t('messages.shared')}
            {hasShared && <ChevronDown className={`size-3.5 transition-transform ${sharedOpen ? 'rotate-180' : ''}`} aria-hidden />}
          </button>
        )}
        {onWallpaper && (
          <button type="button" onClick={onWallpaper} aria-label={t('messages.wallpaper')} title={t('messages.wallpaper')}
            className="hidden size-9 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-card hover:text-foreground sm:flex">
            <ImageIcon className="size-[18px]" />
          </button>
        )}
        <UserActionsMenu userName={c.other.userName} displayName={c.other.displayName} conversationId={c.id}
          triggerClassName="size-9 md:size-11"
          extraItems={onWallpaper && (
            <DropdownMenuItem className="sm:hidden" onSelect={onWallpaper}><ImageIcon />{t('messages.wallpaper')}</DropdownMenuItem>
          )} />
      </div>

      {m && hasShared && sharedOpen && (
        <div className="px-2 pb-1.5 md:px-3">
          <button type="button" onClick={() => setVerdictOpen(true)} aria-label={t('messages.openVerdict')}
            className="group flex max-w-full items-center gap-1.5 overflow-hidden rounded-lg px-1.5 py-1 text-left hover:bg-card active:bg-card">
            <span className="mr-1 shrink-0 text-xs text-muted-foreground">{t('messages.shared')}</span>
            {m.titles.map(title => (
              <span key={title.id} title={title.name}
                className="block h-9 w-6 shrink-0 overflow-hidden rounded-sm bg-accent">
                {posterUrl(title.posterPath) && <img src={posterUrl(title.posterPath)!} alt="" className="size-full object-cover" />}
              </span>
            ))}
            {extra > 0 && <span className="shrink-0 text-xs text-muted-foreground group-hover:text-foreground">+{extra}</span>}
            <ChevronRight className="size-3.5 shrink-0 text-muted-foreground group-hover:text-foreground" aria-hidden />
          </button>
        </div>
      )}
      {verdictOpen && <VerdictDialog onClose={() => setVerdictOpen(false)} userName={c.other.userName} otherName={c.other.displayName} />}
    </header>
  )
}

/** Yalnız açılanda göstərilir (profil sorğusu da onda gedir). Söhbətdən: profildəki zövq verdikti, "Bütün ortaq filmlər" eyni dialoqda siyahıya keçir. */
function VerdictDialog({ onClose, userName, otherName }: {
  onClose: () => void; userName: string; otherName: string
}) {
  const { t } = useTranslation()
  const profile = useProfile(userName)
  const [view, setView] = useState<'verdict' | 'list'>('verdict')
  const match = profile.data?.match

  return (
    <Dialog open onOpenChange={next => !next && onClose()}>
      <DialogContent className="flex max-h-[85dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-md">
        {view === 'list' && match ? (
          <SharedFilmsPanel userName={userName} otherName={otherName} count={match.sharedCount} onBack={() => setView('verdict')} />
        ) : (
          <div className="overflow-y-auto">
            <DialogTitle className="sr-only">{t('profile.verdict')}</DialogTitle>
            {match
              ? <TasteVerdict match={match} userName={userName} otherName={otherName} onShowAll={() => setView('list')}
                className="rounded-none border-0 bg-transparent pt-6" />
              : <div className="h-64 animate-pulse bg-card" />}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

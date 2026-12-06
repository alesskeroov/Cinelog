import { Ban, Check, CheckCheck, MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import type { MessageDto } from '@/api/types'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import { currentLocale } from '@/i18n'

/** Backend ilə eyni: göndərildikdən sonra 15 dəqiqə ərzində redaktə olunur. */
export const EDIT_WINDOW_MS = 15 * 60_000
const LONG_PRESS_MS = 500

const clock = (iso: string) => new Date(iso).toLocaleTimeString(currentLocale(), { hour: '2-digit', minute: '2-digit' })

type Props = {
  message: MessageDto
  /** Film kartı (Task 6) — mətndən əvvəl göstərilir. */
  attachment?: ReactNode
  /** Əvvəlki/növbəti mesaj eyni adamındır — künclər birləşir, aralıq kiçilir. */
  joinPrev?: boolean
  joinNext?: boolean
  onEdit: (message: MessageDto) => void
  onDelete: (message: MessageDto) => void
}

/** WhatsApp üslublu balon: saat və ✓ balonun içində; öz mesajımda ⋯ menyusu (telefonda uzun basma). */
export function MessageBubble({ message: m, attachment, joinPrev = false, joinNext = false, onEdit, onDelete }: Props) {
  const { t } = useTranslation()
  const [menuOpen, setMenuOpenState] = useState(false)
  const [canEdit, setCanEdit] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const pressTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const editChosen = useRef(false)

  const canAct = m.isMine && !m.isDeleted
  // Redaktə müddəti menyu açılan anda yoxlanılır (render zamanı saat oxunmur)
  const setMenuOpen = (open: boolean) => {
    if (open) setCanEdit(Date.now() - Date.parse(m.sentAt) < EDIT_WINDOW_MS)
    setMenuOpenState(open)
  }

  const startPress = () => {
    if (canAct) pressTimer.current = setTimeout(() => setMenuOpen(true), LONG_PRESS_MS)
  }
  const endPress = () => clearTimeout(pressTimer.current)

  const meta = (
    <span className={cn('ml-2 inline-flex translate-y-0.5 items-center gap-1 whitespace-nowrap text-[10px] float-right',
      m.isMine && !m.isDeleted ? 'text-brand-foreground/75 dark:text-foreground/55' : 'text-muted-foreground')}>
      {m.editedAt && !m.isDeleted && <span>{t('messages.edited')} ·</span>}
      {clock(m.sentAt)}
      {m.isMine && !m.isDeleted && <Ticks status={m.status} />}
    </span>
  )

  return (
    <li className={cn('group flex items-center gap-1', m.isMine ? 'justify-end' : 'justify-start', joinPrev ? 'mt-0.5' : 'mt-2')}>
      {canAct && (
        <DropdownMenu open={menuOpen} onOpenChange={setMenuOpen}>
          <DropdownMenuTrigger asChild>
            <button type="button" aria-label={t('messages.actions')}
              className="flex size-8 items-center justify-center rounded-full text-muted-foreground opacity-0 transition-opacity hover:bg-card focus-visible:opacity-100 group-hover:opacity-100 data-[state=open]:opacity-100">
              <MoreHorizontal className="size-4" />
            </button>
          </DropdownMenuTrigger>
          {/* Redaktə seçiləndə fokus input-da qalsın (Radix standart olaraq ⋯ düyməsinə qaytarır) */}
          <DropdownMenuContent align="end" onCloseAutoFocus={e => {
            if (editChosen.current) e.preventDefault()
            editChosen.current = false
          }}>
            {canEdit && (
              <DropdownMenuItem onSelect={() => { editChosen.current = true; onEdit(m) }}><Pencil />{t('messages.edit')}</DropdownMenuItem>
            )}
            <DropdownMenuItem onSelect={() => setConfirmDelete(true)} className="text-destructive focus:text-destructive">
              <Trash2 />{t('messages.delete')}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      )}

      <div onPointerDown={startPress} onPointerUp={endPress} onPointerLeave={endPress} onPointerCancel={endPress} onContextMenu={e => canAct && e.preventDefault()}
        className={cn('max-w-[78%] rounded-2xl px-3 py-1.5 text-sm leading-snug break-words select-text md:max-w-[62%]',
          m.isDeleted ? 'border border-dashed border-border bg-background/60 italic text-muted-foreground'
            // Qaranlıq temada parlaq yaşıl göz yorur — WhatsApp kimi tünd, sakit yaşıl
            : m.isMine ? 'bg-brand text-brand-foreground dark:bg-[color-mix(in_oklab,var(--brand)_32%,var(--background))] dark:text-foreground'
              : 'bg-card/95 backdrop-blur-sm dark:bg-[color-mix(in_oklab,var(--foreground)_9%,var(--background))]',
          // Qrup daxilində qonşu tərəfdəki künclər kiçilir (son mesajın "quyruğu" da kiçik qalır)
          m.isMine ? cn(joinPrev && 'rounded-tr-sm', 'rounded-br-sm') : cn(joinPrev && 'rounded-tl-sm', 'rounded-bl-sm'),
          joinNext && (m.isMine ? 'rounded-br-sm' : 'rounded-bl-sm'))}>
        {m.isDeleted ? (
          <p><Ban className="mr-1 inline size-3.5 -translate-y-px" />{t('messages.deleted')}{meta}</p>
        ) : (
          <>
            {attachment}
            {(m.body || !attachment) && <p className="whitespace-pre-line">{m.body}{meta}</p>}
            {!m.body && attachment && <p className="flow-root">{meta}</p>}
          </>
        )}
      </div>

      <ConfirmDialog open={confirmDelete} onOpenChange={setConfirmDelete}
        title={t('messages.deleteTitle')} description={t('messages.deleteText')}
        confirmLabel={t('messages.delete')} onConfirm={() => onDelete(m)} />
    </li>
  )
}

/** ✓ göndərildi, ✓✓ çatdı, mavi ✓✓ görüldü. */
function Ticks({ status }: { status: string | null }) {
  const { t } = useTranslation()
  if (status === 'seen')
    return <CheckCheck aria-label={t('messages.status.seen')} className="size-3.5 text-sky-200 dark:text-sky-400" strokeWidth={2.5} />
  if (status === 'delivered')
    return <CheckCheck aria-label={t('messages.status.delivered')} className="size-3.5" />
  return <Check aria-label={t('messages.status.sent')} className="size-3.5" />
}

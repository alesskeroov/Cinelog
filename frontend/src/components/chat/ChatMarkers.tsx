import { useTranslation } from 'react-i18next'
import { dayLabel } from './dayLabel'

/** "Bu gün", "Dünən", ... ayırıcısı. */
export function DaySeparator({ iso }: { iso: string }) {
  return (
    <li role="separator" className="my-2 flex justify-center">
      <span className="rounded-full bg-card px-3 py-0.5 text-[11px] text-muted-foreground">{dayLabel(iso)}</span>
    </li>
  )
}

/** "N oxunmamış mesaj" xətti. */
export function UnreadLine({ count }: { count: number }) {
  const { t } = useTranslation()
  return (
    <li role="separator" className="my-2 flex items-center gap-2 text-[11px] text-brand before:h-px before:flex-1 before:bg-brand/40 after:h-px after:flex-1 after:bg-brand/40">
      {t('messages.unread', { count })}
    </li>
  )
}

/** "Yazır…" balonu: üç nöqtə. */
export function TypingBubble() {
  const { t } = useTranslation()
  return (
    <li className="flex justify-start" aria-label={t('messages.typing')}>
      <span className="flex gap-1 rounded-[1.125rem] rounded-bl-md bg-card px-3 py-2.5">
        {[0, 150, 300].map(delay => (
          <span key={delay} className="size-1.5 animate-bounce rounded-full bg-muted-foreground" style={{ animationDelay: `${delay}ms` }} />
        ))}
      </span>
    </li>
  )
}

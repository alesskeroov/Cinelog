import { EyeOff } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

/**
 * Spoilerli mətn: əvvəlcə bulanıq, seçilməz və ekran oxuyucudan gizli.
 * "Göstər" klikindən sonra adi mətn kimi açılır (yalnız bu rəy).
 */
export function SpoilerText({ text, spoiler, className = 'text-sm' }: { text: string; spoiler: boolean; className?: string }) {
  const { t } = useTranslation()
  const [revealed, setRevealed] = useState(!spoiler)

  if (revealed) return <p className={`${className} whitespace-pre-line break-words`}>{text}</p>

  return (
    <div className="relative">
      <p aria-hidden="true" className={`${className} pointer-events-none whitespace-pre-line break-words blur-sm select-none`}>{text}</p>
      <div className="absolute inset-0 flex items-center justify-center">
        <button type="button" onClick={() => setRevealed(true)}
          className="flex min-h-9 items-center gap-2 rounded-full border border-destructive/40 font-sans bg-destructive/15 px-3 text-xs font-medium text-destructive backdrop-blur hover:bg-destructive/25">
          <EyeOff className="size-3.5" />{t('reviews.spoiler')}
        </button>
      </div>
    </div>
  )
}

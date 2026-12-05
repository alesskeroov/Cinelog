import { useState } from 'react'
import { cn } from '@/lib/utils'

const SIZES = { sm: 'size-8 text-sm', md: 'size-12 text-lg', lg: 'size-20 text-3xl' }

type Props = { name: string; src?: string | null; size?: keyof typeof SIZES; className?: string }

/** Profil şəkli; yoxdursa (və ya yüklənmirsə) boz fonda ağ insan siluyeti. */
export function Avatar({ name, src, size = 'md', className }: Props) {
  const [failed, setFailed] = useState(false)
  const classes = cn('flex shrink-0 items-center justify-center overflow-hidden rounded-full', SIZES[size], className)

  if (src && !failed)
    return <img src={src} alt={name} onError={() => setFailed(true)} className={cn(classes, 'bg-accent object-cover')} />

  return (
    <span aria-hidden data-testid="avatar-placeholder" className={cn(classes, 'bg-[#6b7280]')}>
      <svg viewBox="0 0 24 24" className="size-full" fill="#e5e7eb">
        <circle cx="12" cy="9.5" r="4" />
        <path d="M4.5 20.5c1.4-3.6 4.3-5.5 7.5-5.5s6.1 1.9 7.5 5.5A10.5 10.5 0 0 1 12 23.5a10.5 10.5 0 0 1-7.5-3z" />
      </svg>
    </span>
  )
}

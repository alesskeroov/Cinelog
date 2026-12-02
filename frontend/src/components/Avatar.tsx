import { useState } from 'react'
import { cn } from '@/lib/utils'

const SIZES = { sm: 'size-8 text-sm', md: 'size-12 text-lg', lg: 'size-20 text-3xl' }

type Props = { name: string; src?: string | null; size?: keyof typeof SIZES; className?: string }

/** Profil şəkli; yoxdursa (və ya yüklənmirsə) adın baş hərfi. */
export function Avatar({ name, src, size = 'md', className }: Props) {
  const [failed, setFailed] = useState(false)
  const classes = cn('flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-accent font-medium', SIZES[size], className)

  if (src && !failed)
    return <img src={src} alt={name} onError={() => setFailed(true)} className={cn(classes, 'object-cover')} />

  return <span aria-hidden className={classes}>{name.trim().charAt(0).toUpperCase()}</span>
}

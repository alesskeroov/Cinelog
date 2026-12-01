import { useState } from 'react'
import { cn } from '@/lib/utils'
import { posterUrl } from '@/lib/tmdbImage'

type Props = { path: string | null | undefined; name: string; className?: string }

/** Plakat (2:3). Şəkil yoxdursa və ya yüklənmirsə — adın baş hərfi ilə boz yer tutucu. */
export function Poster({ path, name, className }: Props) {
  const [failed, setFailed] = useState(false)
  const src = failed ? null : posterUrl(path)

  return (
    <div className={cn('relative aspect-[2/3] w-full overflow-hidden rounded-lg bg-accent', className)}>
      {src ? (
        <img src={src} alt={name} loading="lazy" onError={() => setFailed(true)} className="size-full object-cover" />
      ) : (
        <div role="img" aria-label={name} className="flex size-full items-center justify-center text-3xl font-semibold text-muted-foreground">
          <span aria-hidden>{name.trim().charAt(0).toUpperCase()}</span>
        </div>
      )}
    </div>
  )
}

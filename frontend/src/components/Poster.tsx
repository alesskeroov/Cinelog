import { useState } from 'react'
import { Clapperboard, Tv } from 'lucide-react'
import { cn } from '@/lib/utils'
import { posterUrl } from '@/lib/tmdbImage'

type Props = {
  path: string | null | undefined
  name: string
  year?: number | null
  mediaType?: 'Movie' | 'TvShow'
  className?: string
  /** Baxmışamsa üstünə gələndə çərçivə yaşıl, baxmamışamsa ağ olur. */
  watched?: boolean
}

// Sinif adları tam yazılıb ki, Tailwind onları fayldan tapıb CSS-ə daxil etsin.
const PALETTE = [
  'bg-violet-100 text-violet-900 border-violet-300 dark:bg-violet-950 dark:text-violet-100 dark:border-violet-800',
  'bg-teal-100 text-teal-900 border-teal-300 dark:bg-teal-950 dark:text-teal-100 dark:border-teal-800',
  'bg-orange-100 text-orange-900 border-orange-300 dark:bg-orange-950 dark:text-orange-100 dark:border-orange-800',
  'bg-pink-100 text-pink-900 border-pink-300 dark:bg-pink-950 dark:text-pink-100 dark:border-pink-800',
  'bg-sky-100 text-sky-900 border-sky-300 dark:bg-sky-950 dark:text-sky-100 dark:border-sky-800',
  'bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950 dark:text-amber-100 dark:border-amber-800',
]

/** Addan sabit rəng: eyni ad hər dəfə eyni rəngi alır. */
export function paletteIndex(name: string): number {
  let h = 0
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return h % PALETTE.length
}

/** Plakat (2:3). Şəkil yoxdursa və ya yüklənmirsə — addan rənglənmiş, ad və il yazılmış yer tutucu. */
export function Poster({ path, name, year, mediaType, className, watched = false }: Props) {
  const [failed, setFailed] = useState(false)
  const src = failed ? null : posterUrl(path)
  const Icon = mediaType === 'TvShow' ? Tv : Clapperboard

  return (
    <div className={cn('@container relative aspect-[2/3] w-full overflow-hidden rounded-[4px] bg-accent',
      // Letterboxd kimi: nazik daxili çərçivə, üstünə gələndə (valideyndə group) kontur — baxılıbsa yaşıl, yoxsa ağ
      'after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:ring-1 after:ring-foreground/10 after:ring-inset after:transition-shadow',
      'group-hover:after:ring-2 group-focus-visible:after:ring-2',
      watched ? 'group-hover:after:ring-green-500 group-focus-visible:after:ring-green-500'
        : 'group-hover:after:ring-white group-focus-visible:after:ring-white', className)}>
      {src ? (
        <img src={src} alt={name} loading="lazy" onError={() => setFailed(true)} className="size-full object-cover" />
      ) : (
        <div role="img" aria-label={name}
          className={cn('flex size-full flex-col items-center justify-center border p-3',
            '@min-[7rem]:items-start @min-[7rem]:justify-between', PALETTE[paletteIndex(name)])}>
          <Icon aria-hidden className="size-5 shrink-0 opacity-70" />
          {/* Kiçik plakatlarda (məs. LogDialog-dakı 48px) yalnız ikon görünür.
              Ad və il CSS ilə (content: attr) çəkilir: kartın altındakı adla DOM-da təkrarlanmasın,
              ekran oxuyucu isə adı yuxarıdakı aria-label-dən eşidir. */}
          <div aria-hidden className="hidden min-w-0 @min-[7rem]:block">
            <p data-title={name} className="line-clamp-4 break-words text-base leading-tight font-semibold before:content-[attr(data-title)]" />
            {year && <p data-year={year} className="mt-1 text-xs opacity-75 before:content-[attr(data-year)]" />}
          </div>
        </div>
      )}
    </div>
  )
}

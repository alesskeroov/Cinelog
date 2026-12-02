import type { TitleSummaryDto } from '@/api/types'
import { posterUrl } from '@/lib/tmdbImage'
import { cn } from '@/lib/utils'

/** Arxa fonda üç sırada fasiləsiz sürüşən plakatlar (dekorativ — ekran oxuyucudan gizli). */
export function PosterMarquee({ titles }: { titles: TitleSummaryDto[] }) {
  const urls = titles.map(t => posterUrl(t.posterPath)).filter((u): u is string => u !== null)
  if (urls.length < 4) return null

  // Hər sıra fərqli sıra ilə başlayır; sonsuz dövr üçün sıra iki dəfə təkrarlanır (−50% sürüşmə)
  const rows = [0, 1, 2].map(r => {
    const shifted = [...urls.slice(r * 3), ...urls.slice(0, r * 3)]
    return [...shifted, ...shifted]
  })

  return (
    <div aria-hidden className="pointer-events-none absolute -inset-x-24 -inset-y-16 flex -rotate-6 flex-col gap-4 opacity-50">
      {rows.map((row, r) => (
        <div key={r} className={cn('flex w-max gap-4', r === 1 ? 'animate-marquee-reverse' : 'animate-marquee')}>
          {row.map((src, i) => (
            <img key={`${r}-${i}`} src={src} alt="" loading="lazy"
              className="aspect-[2/3] w-28 shrink-0 rounded-xl object-cover shadow-2xl md:w-36" />
          ))}
        </div>
      ))}
    </div>
  )
}

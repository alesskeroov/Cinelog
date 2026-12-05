import type { TitleSummaryDto } from '@/api/types'
import { posterUrl } from '@/lib/tmdbImage'
import { cn } from '@/lib/utils'

/** Sütunlar növbə ilə yuxarı/aşağı, fərqli sürətlə axır. */
const COLUMNS = [
  { anim: 'animate-scroll-up', offset: 0 },
  { anim: 'animate-scroll-down', offset: 4 },
  { anim: 'animate-scroll-up-slow', offset: 8 },
]

/**
 * Hero-nun sağında 3D əyilmiş plakat divarı (dekorativ — ekran oxuyucudan gizli).
 * Kənarlar maska ilə əriyir; fon qaraldılmır, plakatlar aydın görünür.
 */
export function PosterColumns({ titles, className }: { titles: TitleSummaryDto[]; className?: string }) {
  const urls = titles.map(t => posterUrl(t.posterPath)).filter((u): u is string => u !== null)
  if (urls.length < 6) return null

  return (
    <div aria-hidden className={cn('pointer-events-none [perspective:1400px]', className)}>
      <div className="flex h-full justify-center gap-4 [transform:rotateX(14deg)_rotateY(-18deg)_rotateZ(6deg)] [mask-image:linear-gradient(to_bottom,transparent,black_18%,black_82%,transparent)]">
        {COLUMNS.map(({ anim, offset }, c) => {
          const list = [...urls.slice(offset), ...urls.slice(0, offset)].slice(0, 8)
          // Sonsuz dövr: siyahı iki dəfə təkrarlanır, sütun −50% sürüşür
          return (
            <div key={c} className={cn('flex w-32 shrink-0 flex-col gap-4 md:w-40', anim, c === 1 && 'mt-16')}>
              {[...list, ...list].map((src, i) => (
                <img key={i} src={src} alt="" loading={i < 4 ? 'eager' : 'lazy'}
                  className="aspect-[2/3] w-full rounded-[4px] object-cover shadow-2xl ring-1 ring-foreground/10" />
              ))}
            </div>
          )
        })}
      </div>
    </div>
  )
}

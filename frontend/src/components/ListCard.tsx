import { Heart, Lock } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { ListSummaryDto } from '@/api/types'
import { posterUrl } from '@/lib/tmdbImage'

type Props = {
  list: ListSummaryDto
  /** Profil tabında sahibinə: gizli siyahını kilid ikonu ilə işarələ */
  showPrivacy?: boolean
}

const STACK = 4

/**
 * Siyahı kartı (Letterboxd üslubu): 4 plakat bir-birinin üstünə düşür, altında ad, müəllif və film sayı.
 * Plakat azdırsa, qalan yerlər solğun boş qutudur — kartlar eyni hündürlükdə qalır.
 */
export function ListCard({ list, showPrivacy }: Props) {
  const { t } = useTranslation()
  const posters = list.previewPosters.slice(0, STACK)

  return (
    <Link to={`/lists/${list.id}`} className="group flex flex-col gap-2">
      <div className="flex rounded-lg bg-accent/40 p-1.5 transition-colors group-hover:bg-accent">
        {Array.from({ length: STACK }, (_, i) => {
          const src = posterUrl(posters[i])
          return (
            <div key={i} style={{ zIndex: STACK - i }}
              className="relative -ml-[12%] aspect-[2/3] w-[34%] overflow-hidden rounded-md border border-background/60 bg-muted shadow-md first:ml-0">
              {src && <img src={src} alt="" loading="lazy" className="size-full object-cover" />}
            </div>
          )
        })}
      </div>
      <div className="min-w-0 px-0.5">
        <p className="flex items-center gap-1.5 font-medium group-hover:text-brand">
          {showPrivacy && !list.isPublic && <Lock className="size-3.5 shrink-0" aria-label={t('lists.private')} />}
          <span className="line-clamp-1 break-words">{list.name}</span>
        </p>
        <p className="text-xs text-muted-foreground">
          {list.owner.displayName} · {t('lists.films', { count: list.filmCount })}
          {list.likeCount > 0 && (
            <span className="ml-2 inline-flex items-center gap-0.5 align-middle" title={t('likes.count', { count: list.likeCount })}>
              <Heart className="size-3 fill-current text-rose-500" aria-hidden />{list.likeCount}
              <span className="sr-only">{t('likes.count', { count: list.likeCount })}</span>
            </span>
          )}
        </p>
      </div>
    </Link>
  )
}

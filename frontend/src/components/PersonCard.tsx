import { Film } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { TitleRefDto, UserSummaryDto } from '@/api/types'
import { Avatar } from './Avatar'
import { Poster } from './Poster'

type Props = {
  user: UserSummaryDto
  percent: number | null
  favorites?: TitleRefDto[] | null
}

const MAX_FAVORITES = 4

/**
 * İnsan sətri (Letterboxd-un üzv axtarışı kimi): avatar, qalın ad və altında istifadəçi adı; sağda
 * sevimli filmlər və uyğunluq faizi. Plakatlar yalnız yer olanda görünür (container query): lentin
 * dar yan sütununda gizlənir. percent null: ortaq film 5-dən azdır.
 */
export function PersonCard({ user, percent, favorites }: Props) {
  const { t } = useTranslation()
  const posters = (favorites ?? []).slice(0, MAX_FAVORITES)

  return (
    <div className="@container border-b border-border last:border-b-0">
      <Link to={`/u/${user.userName}`} aria-label={user.displayName} className="group flex items-center gap-5 py-5">
        <Avatar name={user.displayName} src={user.avatarUrl}
          className="size-14 shrink-0 text-xl ring-1 ring-white/10 transition group-hover:ring-brand/60" />

        <div className="min-w-0 flex-1">
          <p className="truncate text-[17px] leading-tight font-bold tracking-tight transition-colors group-hover:text-brand">
            {user.displayName}
          </p>
          <p className="mt-1 truncate text-sm text-muted-foreground">{user.userName}</p>
        </div>

        {/* Həmişə 4 yer: sevimli film çatmayanda boş yer kəsik xətli çərçivə və solğun lent ikonu ilə görünür */}
        <div className="hidden w-48 shrink-0 grid-cols-4 gap-1.5 @lg:grid" aria-label={t('discover.favorites')}>
          {posters.map(p => (
            <Poster key={p.id} path={p.posterPath} name={p.name} className="rounded-[3px] ring-1 ring-white/10 ring-inset" />
          ))}
          {Array.from({ length: MAX_FAVORITES - posters.length }, (_, i) => (
            <div key={`empty-${i}`} aria-hidden
              className="grid aspect-[2/3] place-items-center rounded-[3px] border border-dashed border-muted-foreground/25 bg-foreground/[0.02]">
              <Film className="size-3.5 text-muted-foreground/35" strokeWidth={1.5} />
            </div>
          ))}
        </div>

        <div className="w-16 shrink-0 text-right">
          {percent !== null ? (
            <>
              <p className="text-2xl leading-none font-bold tracking-tight tabular-nums">
                {percent}<span className="text-base font-semibold text-muted-foreground">%</span>
              </p>
              <p className="mt-1.5 text-[10px] font-medium tracking-[0.14em] text-muted-foreground uppercase">{t('discover.matchLabel')}</p>
            </>
          ) : (
            <p className="text-[11px] leading-tight text-muted-foreground">{t('discover.fewSharedShort')}</p>
          )}
        </div>
      </Link>
    </div>
  )
}

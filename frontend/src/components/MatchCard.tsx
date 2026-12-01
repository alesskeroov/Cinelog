import { ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { MatchDto } from '@/api/types'
import { Avatar } from './Avatar'

/**
 * "Səninlə uyğun gələnlər" kartı: yalnız insan (Kəşf hesabları göstərmək üçündür, filmlər profildədir).
 * Bütün kart profilə linkdir.
 */
export function MatchCard({ match }: { match: MatchDto }) {
  const { t } = useTranslation()
  return (
    <Link to={`/u/${match.user.userName}`} aria-label={match.user.displayName}
      className="group flex items-center gap-4 rounded-2xl border border-border bg-card p-4 transition-colors hover:border-brand/40">
      <Avatar name={match.user.displayName} size="md" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{match.user.displayName}</p>
        <p className="truncate text-xs text-muted-foreground">@{match.user.userName}</p>
        <p className="mt-1 text-xs text-muted-foreground">{t('discover.sharedCount', { count: match.sharedCount })}</p>
      </div>
      <div className="flex flex-col items-end gap-1">
        <span className="text-2xl font-semibold text-brand tabular-nums">{match.percent}%</span>
        <div className="h-1 w-16 rounded-full bg-accent">
          <div className="h-1 rounded-full bg-brand" style={{ width: `${match.percent}%` }} />
        </div>
      </div>
      <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
    </Link>
  )
}

import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { MatchDto } from '@/api/types'
import { Avatar } from './Avatar'
import { Poster } from './Poster'

/** "Səninlə uyğun gələnlər" kartı (H üslubu). Bütün kart profilə linkdir. */
export function MatchCard({ match }: { match: MatchDto }) {
  const { t } = useTranslation()
  return (
    <Link to={`/u/${match.user.userName}`} aria-label={match.user.displayName}
      className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-4 transition-colors hover:border-brand/40">
      <div className="flex items-center gap-3">
        <Avatar name={match.user.displayName} />
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{match.user.displayName}</p>
          <p className="text-xs text-muted-foreground">{t('discover.sharedCount', { count: match.sharedCount })}</p>
        </div>
        <div className="text-right">
          <p className="text-2xl font-semibold text-brand tabular-nums">{match.percent}%</p>
          <div className="h-1 w-16 rounded-full bg-accent">
            <div className="h-1 rounded-full bg-brand" style={{ width: `${match.percent}%` }} />
          </div>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2">
        {match.shared.map(s => <Poster key={s.id} path={s.posterPath} name={s.name} />)}
      </div>
    </Link>
  )
}

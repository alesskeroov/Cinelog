import { ChevronRight } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { UserSummaryDto } from '@/api/types'
import { Avatar } from './Avatar'

type Props = { user: UserSummaryDto; percent: number | null; sharedCount: number }

/**
 * İnsan kartı (Kəşf: uyğunluqlar və axtarış nəticələri). Yalnız insan — filmlər profildədir.
 * percent null: ortaq film 5-dən azdır, faiz hələ etibarlı deyil.
 */
export function PersonCard({ user, percent, sharedCount }: Props) {
  const { t } = useTranslation()
  return (
    <Link to={`/u/${user.userName}`} aria-label={user.displayName}
      className="group flex items-center gap-4 rounded-2xl border border-border bg-card p-4 transition-colors hover:border-brand/40">
      <Avatar name={user.displayName} size="md" />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{user.displayName}</p>
        <p className="truncate text-xs text-muted-foreground">@{user.userName}</p>
        {percent !== null && (
          <p className="mt-1 text-xs text-muted-foreground">{t('discover.sharedCount', { count: sharedCount })}</p>
        )}
      </div>
      {percent !== null ? (
        <div className="flex flex-col items-end gap-1">
          <span className="text-2xl font-semibold text-brand tabular-nums">{percent}%</span>
          <div className="h-1 w-16 rounded-full bg-accent">
            <div className="h-1 rounded-full bg-brand" style={{ width: `${percent}%` }} />
          </div>
        </div>
      ) : (
        <span className="text-xs text-muted-foreground">{t('discover.fewShared', { count: sharedCount })}</span>
      )}
      <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
    </Link>
  )
}

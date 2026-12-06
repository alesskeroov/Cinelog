import { Link } from 'react-router'
import type { AdminReportRow } from '@/api/admin'
import { Avatar } from '@/components/Avatar'
import { cn } from '@/lib/utils'
import { formatDate, REASON_LABELS } from './format'

export function UserCell({ user, banned }: { user: { userName: string; displayName: string; avatarUrl?: string | null }; banned?: boolean }) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      <Avatar name={user.displayName} src={user.avatarUrl ?? null} size="sm" />
      <span className="truncate font-medium">@{user.userName}</span>
      {banned && <BannedBadge />}
    </span>
  )
}

export const BannedBadge = () => (
  <span className="shrink-0 rounded bg-destructive/15 px-1.5 py-0.5 text-[11px] font-semibold text-destructive">BANLI</span>
)

/** Şikayət sətri: siyahıda və istifadəçi detalında eynidir. */
export function ReportRowLink({ report }: { report: AdminReportRow }) {
  return (
    <Link to={`/admin/reports/${report.id}`}
      className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_8rem_9rem] items-center gap-3 border-b border-border px-4 py-3 text-sm transition-colors hover:bg-accent">
      <span className="flex min-w-0 items-center gap-2">
        <UserCell user={report.reported} banned={report.reportedIsBanned} />
        {report.status === 'Open' && report.reportedOpenCount > 1 && (
          <span className="shrink-0 text-xs text-muted-foreground">({report.reportedOpenCount} açıq)</span>
        )}
      </span>
      <span className="truncate text-muted-foreground">← @{report.reporter.userName}</span>
      <span className={cn(report.reason === 'Harassment' && 'text-destructive')}>{REASON_LABELS[report.reason]}</span>
      <span className="text-right text-xs text-muted-foreground">{formatDate(report.createdAt)}</span>
    </Link>
  )
}

export const PageTitle = ({ children }: { children: React.ReactNode }) => (
  <h1 className="mb-4 text-xl font-semibold">{children}</h1>
)

import { useSearchParams } from 'react-router'
import { ADMIN_PAGE_SIZE, useAdminReports, type ReportStatus } from '@/api/admin'
import { Pagination } from '@/components/Pagination'
import { Segmented } from '@/components/Segmented'
import { PageTitle, ReportRowLink } from './ui'

const STATUS_OPTIONS = [
  { value: 'Open', label: 'Açıq' },
  { value: 'Closed', label: 'Bağlı' },
] as const

export function AdminReportsPage() {
  // Filtr və səhifə ünvanda saxlanır: detaldan geri qayıdanda yer itmir
  const [params, setParams] = useSearchParams()
  const status: ReportStatus = params.get('status') === 'Closed' ? 'Closed' : 'Open'
  const page = Math.max(1, Number(params.get('page')) || 1)
  const reports = useAdminReports(status, page)

  return (
    <div className="max-w-5xl">
      <div className="mb-4 flex items-center justify-between gap-4">
        <PageTitle>Şikayətlər</PageTitle>
        <Segmented label="Status" value={status} options={STATUS_OPTIONS}
          onChange={s => setParams({ status: s })} />
      </div>

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        {reports.isPending && <p className="p-4 text-sm text-muted-foreground">Yüklənir…</p>}
        {reports.isError && <p className="p-4 text-sm text-destructive">Şikayətlər yüklənmədi.</p>}
        {reports.data?.items.length === 0 && (
          <p className="p-4 text-sm text-muted-foreground">{status === 'Open' ? 'Açıq şikayət yoxdur.' : 'Bağlı şikayət yoxdur.'}</p>
        )}
        {reports.data?.items.map(r => <ReportRowLink key={r.id} report={r} />)}
      </div>

      {reports.data && reports.data.total > ADMIN_PAGE_SIZE && (
        <Pagination className="mt-4" page={page} hasMore={page * ADMIN_PAGE_SIZE < reports.data.total}
          disabled={reports.isFetching} onChange={p => setParams({ status, page: String(p) })} />
      )}
    </div>
  )
}

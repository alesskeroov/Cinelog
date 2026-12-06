import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { useAdminReport, useCloseReport } from '@/api/admin'
import { errorMessage } from '@/api/problem'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import i18n from '@/i18n'
import { BanDialog } from './BanDialog'
import { formatDate, REASON_LABELS } from './format'
import { PageTitle, UserCell } from './ui'

export function AdminReportPage() {
  const { id = '' } = useParams()
  const report = useAdminReport(id)
  const close = useCloseReport()
  const [note, setNote] = useState('')
  const [banOpen, setBanOpen] = useState(false)

  if (report.isPending) return <p className="text-sm text-muted-foreground">Yüklənir…</p>
  if (report.isError) return <p className="text-sm text-destructive">Şikayət tapılmadı.</p>
  const r = report.data

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <Link to="/admin/reports" className="text-sm text-muted-foreground hover:text-foreground">← Şikayətlər</Link>
      <PageTitle>Şikayət: {REASON_LABELS[r.reason]}</PageTitle>

      <section className="grid gap-3 rounded-xl border border-border bg-card p-4 text-sm sm:grid-cols-2">
        <div>
          <p className="mb-1 text-xs text-muted-foreground">Şikayət olunan</p>
          <Link to={`/admin/users/${r.reported.userName}`} className="hover:underline">
            <UserCell user={r.reported} banned={r.reportedIsBanned} />
          </Link>
          <Link to={`/u/${r.reported.userName}`} className="mt-1 block text-xs text-muted-foreground hover:underline">Profilə bax ↗</Link>
        </div>
        <div>
          <p className="mb-1 text-xs text-muted-foreground">Şikayətçi</p>
          <Link to={`/admin/users/${r.reporter.userName}`} className="hover:underline"><UserCell user={r.reporter} /></Link>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Tarix</p>
          <p>{formatDate(r.createdAt)}</p>
        </div>
        <div>
          <p className="text-xs text-muted-foreground">Status</p>
          <p>{r.status === 'Open' ? 'Açıq' : 'Bağlı'}</p>
        </div>
        {r.note && (
          <div className="sm:col-span-2">
            <p className="text-xs text-muted-foreground">Şikayətçinin qeydi</p>
            <p className="whitespace-pre-wrap">{r.note}</p>
          </div>
        )}
      </section>

      {r.conversationId && (
        <section>
          <h2 className="mb-1 font-semibold">@{r.reported.userName}-in son mesajları</h2>
          <p className="mb-3 text-xs text-muted-foreground">Yalnız şikayət olunanın bu söhbətdəki mesajları göstərilir, qarşı tərəfinki gizlidir.</p>
          {r.messages.length === 0 ? (
            <p className="text-sm text-muted-foreground">Mesaj yoxdur (söhbət silinmiş ola bilər).</p>
          ) : (
            <ul className="flex flex-col gap-2">
              {r.messages.map((m, i) => (
                <li key={i} className="rounded-lg border border-border bg-card px-3 py-2 text-sm">
                  <div className="mb-1 flex flex-wrap gap-2 text-xs text-muted-foreground">
                    <span>{formatDate(m.sentAt)}</span>
                    {m.editedAt && <span>(redaktə olunub)</span>}
                    {m.isHidden && <span>(çatdırılmayıb)</span>}
                  </div>
                  {m.isDeleted ? <p className="italic text-muted-foreground">(silinib)</p> : (
                    <>
                      {m.titleName && <p className="text-xs">🎬 {m.titleName}</p>}
                      {m.body && <p className="whitespace-pre-wrap break-words">{m.body}</p>}
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {r.status === 'Open' ? (
        <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4">
          <h2 className="font-semibold">Qərar</h2>
          <Textarea placeholder="Admin qeydi (istəyə bağlı)" value={note} maxLength={1000} rows={2} onChange={e => setNote(e.target.value)} />
          {close.isError && <p role="alert" className="text-sm text-destructive">{errorMessage(close.error, i18n.t)}</p>}
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" disabled={close.isPending}
              onClick={() => close.mutate({ id: r.id, note: note.trim() || null })}>Bağla</Button>
            {!r.reportedIsBanned && <Button variant="destructive" onClick={() => setBanOpen(true)}>@{r.reported.userName} banla</Button>}
          </div>
        </section>
      ) : (
        <section className="rounded-xl border border-border bg-card p-4 text-sm">
          <p>Bağlayıb: {r.closedByUserName ? `@${r.closedByUserName}` : '—'}{r.closedAt && `, ${formatDate(r.closedAt)}`}</p>
          {r.adminNote && <p className="mt-1 whitespace-pre-wrap text-muted-foreground">{r.adminNote}</p>}
        </section>
      )}

      <BanDialog userName={r.reported.userName} open={banOpen} onOpenChange={setBanOpen} />
    </div>
  )
}

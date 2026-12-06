import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { useAdminUser, useUnbanUser } from '@/api/admin'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { Avatar } from '@/components/Avatar'
import { Button } from '@/components/ui/button'
import { BanDialog } from './BanDialog'
import { formatDate } from './format'
import { BannedBadge, PageTitle, ReportRowLink } from './ui'

export function AdminUserPage() {
  const { userName = '' } = useParams()
  const user = useAdminUser(userName)
  const unban = useUnbanUser()
  const [banOpen, setBanOpen] = useState(false)
  const [unbanOpen, setUnbanOpen] = useState(false)

  if (user.isPending) return <p className="text-sm text-muted-foreground">Yüklənir…</p>
  if (user.isError) return <p className="text-sm text-destructive">İstifadəçi tapılmadı.</p>
  const u = user.data
  const isAdmin = u.role === 'Admin'

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <Link to="/admin/users" className="text-sm text-muted-foreground hover:text-foreground">← İstifadəçilər</Link>

      <div className="flex items-center gap-3">
        <Avatar name={u.displayName} src={u.avatarUrl ?? null} size="lg" />
        <div className="min-w-0">
          <PageTitle>{u.displayName}</PageTitle>
          <p className="-mt-3 flex items-center gap-2 text-sm text-muted-foreground">
            @{u.userName} {isAdmin && <span className="text-xs font-semibold">ADMIN</span>} {u.isBanned && <BannedBadge />}
          </p>
        </div>
      </div>

      <section className="grid gap-3 rounded-xl border border-border bg-card p-4 text-sm sm:grid-cols-2">
        <Field label="E-poçt">{u.email} {u.emailConfirmed ? '✓' : '(təsdiqlənməyib)'}</Field>
        <Field label="Qeydiyyat">{formatDate(u.createdAt)}</Field>
        <Field label="Profil"><Link to={`/u/${u.userName}`} className="hover:underline">Profilə bax ↗</Link></Field>
      </section>

      {!isAdmin && (
        <section className="flex flex-col gap-3 rounded-xl border border-border bg-card p-4 text-sm">
          <h2 className="font-semibold">Ban</h2>
          {u.isBanned ? (
            <>
              <Field label="Səbəb"><span className="whitespace-pre-wrap">{u.banReason}</span></Field>
              <Field label="Bitir">{u.bannedUntil ? formatDate(u.bannedUntil) : 'Daimi'}</Field>
              <Field label="Banlayıb">
                {u.bannedByUserName ? `@${u.bannedByUserName}` : '—'}{u.bannedAt && `, ${formatDate(u.bannedAt)}`}
              </Field>
              <Button variant="outline" className="self-start" disabled={unban.isPending} onClick={() => setUnbanOpen(true)}>Banı götür</Button>
            </>
          ) : (
            <Button variant="destructive" className="self-start" onClick={() => setBanOpen(true)}>Banla</Button>
          )}
        </section>
      )}

      <section>
        <h2 className="mb-2 font-semibold">Ona qarşı şikayətlər ({u.reports.length})</h2>
        {u.reports.length === 0 ? <p className="text-sm text-muted-foreground">Şikayət yoxdur.</p> : (
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            {u.reports.map(r => <ReportRowLink key={r.id} report={r} />)}
          </div>
        )}
      </section>

      <BanDialog userName={u.userName} open={banOpen} onOpenChange={setBanOpen} />
      <ConfirmDialog open={unbanOpen} onOpenChange={setUnbanOpen} title={`@${u.userName} banı götürülsün?`}
        description="Yenidən daxil ola biləcək." confirmLabel="Banı götür" onConfirm={() => unban.mutate(u.userName)} />
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p>{children}</p>
    </div>
  )
}

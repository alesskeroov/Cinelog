import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router'
import { useAdminUsers } from '@/api/admin'
import { Input } from '@/components/ui/input'
import { formatDate } from './format'
import { PageTitle, UserCell } from './ui'

export function AdminUsersPage() {
  const [params, setParams] = useSearchParams()
  const [text, setText] = useState(params.get('q') ?? '')
  const q = params.get('q') ?? ''

  // 300ms gözləyir: hər hərfə sorğu getməsin
  useEffect(() => {
    const timer = setTimeout(() => setParams(text.trim() ? { q: text.trim() } : {}, { replace: true }), 300)
    return () => clearTimeout(timer)
  }, [text, setParams])

  const users = useAdminUsers(q)

  return (
    <div className="max-w-5xl">
      <PageTitle>İstifadəçilər</PageTitle>
      <Input type="search" placeholder="İstifadəçi adı, ad və ya e-poçt" value={text} onChange={e => setText(e.target.value)}
        className="mb-4 max-w-md" aria-label="İstifadəçi axtar" />

      <div className="overflow-hidden rounded-xl border border-border bg-card">
        {users.isPending && <p className="p-4 text-sm text-muted-foreground">Yüklənir…</p>}
        {users.isError && <p className="p-4 text-sm text-destructive">İstifadəçilər yüklənmədi.</p>}
        {users.data?.length === 0 && <p className="p-4 text-sm text-muted-foreground">Heç kim tapılmadı.</p>}
        {users.data?.map(u => (
          <Link key={u.userName} to={`/admin/users/${u.userName}`}
            className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_6rem_9rem] items-center gap-3 border-b border-border px-4 py-3 text-sm transition-colors hover:bg-accent">
            <UserCell user={u} banned={u.isBanned} />
            <span className="truncate text-muted-foreground">{u.email}</span>
            <span className="text-xs">{u.role === 'Admin' ? 'Admin' : ''}</span>
            <span className="text-right text-xs text-muted-foreground">{formatDate(u.createdAt)}</span>
          </Link>
        ))}
      </div>
    </div>
  )
}

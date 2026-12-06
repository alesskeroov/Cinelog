import { NavLink, Outlet } from 'react-router'
import { useAdminReports } from '@/api/admin'
import { cn } from '@/lib/utils'

const link = ({ isActive }: { isActive: boolean }) =>
  cn('flex items-center justify-between rounded-lg px-3 py-2 text-sm transition-colors',
    isActive ? 'bg-accent font-medium text-foreground' : 'text-muted-foreground hover:bg-accent hover:text-foreground')

/** Admin panelin çərçivəsi: solda menyu, sağda səhifə. Desktop üçündür, mobildə menyu yuxarıya keçir. */
export function AdminShell() {
  const open = useAdminReports('Open', 1)

  return (
    <div className="flex min-h-svh flex-col bg-background md:flex-row">
      <aside className="flex shrink-0 flex-col gap-1 border-border p-3 md:w-56 md:border-r">
        <p className="px-3 pt-1 pb-3 text-sm font-semibold">Cinelog Admin</p>
        <NavLink to="/admin/reports" className={link}>
          Şikayətlər
          {!!open.data?.total && (
            <span className="rounded-full bg-destructive px-2 text-xs font-semibold text-white">{open.data.total}</span>
          )}
        </NavLink>
        <NavLink to="/admin/users" className={link}>İstifadəçilər</NavLink>
        <NavLink to="/" className={cn(link({ isActive: false }), 'mt-auto')}>← Sayta qayıt</NavLink>
      </aside>
      <main className="min-w-0 flex-1 p-4 md:p-8">
        <Outlet />
      </main>
    </div>
  )
}

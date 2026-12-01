import { LogIn } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink } from 'react-router'
import { useCounts } from '@/api/conversations'
import { useAuth } from '@/auth/useAuth'
import { cn } from '@/lib/utils'
import { Logo } from './Logo'
import { navItems } from './navItems'
import { ThemeToggle } from './ThemeToggle'

/** Kompüter (≥768px): solda sabit menyu. */
export function Sidebar() {
  const { t } = useTranslation()
  const counts = useCounts()
  const unread = (counts.data?.pendingRequests ?? 0) + (counts.data?.unreadMessages ?? 0)
  const { status, user } = useAuth()

  return (
    <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col border-r border-border px-4 py-6 md:flex">
      <Link to="/" className="mb-8 px-3"><Logo /></Link>

      <nav aria-label={t('nav.main')} className="flex flex-col gap-1">
        {navItems(user?.userName).map(({ to, labelKey, icon: Icon, end }) => (
          <NavLink key={to} to={to} end={end} className={({ isActive }) => cn(
            'flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm text-muted-foreground transition-colors hover:text-foreground',
            isActive && 'bg-card text-foreground',
          )}>
            <Icon className="size-5" />
            {t(labelKey)}
            {to === '/messages' && unread > 0 && (' ')}
            {to === '/messages' && unread > 0 && (
              <span className="ml-auto rounded-full bg-brand px-1.5 text-xs font-semibold text-brand-foreground">{unread}</span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="mt-auto flex flex-col gap-2">
        <ThemeToggle withLabel />
        {status === 'authenticated' && user ? (
          <div className="flex items-center gap-3 px-3 py-2 text-sm">
            <span className="flex size-8 items-center justify-center rounded-full bg-accent font-medium">
              {user.displayName.charAt(0).toUpperCase()}
            </span>
            <span className="truncate">{user.displayName}</span>
          </div>
        ) : (
          <Link to="/login" className="flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm hover:bg-card">
            <LogIn className="size-5" />{t('nav.login')}
          </Link>
        )}
      </div>
    </aside>
  )
}

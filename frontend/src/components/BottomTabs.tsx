import { useTranslation } from 'react-i18next'
import { NavLink } from 'react-router'
import { useCounts } from '@/api/conversations'
import { useAuth } from '@/auth/useAuth'
import { cn } from '@/lib/utils'
import { badgeCount, navItems } from './navItems'

/** Telefon (<768px): ekranın altında tab menyusu. */
export function BottomTabs() {
  const { t } = useTranslation()
  const counts = useCounts()
  const { user } = useAuth()

  return (
    <nav aria-label={t('nav.bottom')}
      className="fixed inset-x-0 bottom-0 z-40 flex border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      {navItems(user?.userName).filter(i => !i.desktopOnly).map(({ to, labelKey, icon: Icon, end, badge }) => {
        const count = badgeCount(badge, counts.data)
        return (
        <NavLink key={to} to={to} end={end} className={({ isActive }) => cn(
          'flex min-h-14 flex-1 flex-col items-center justify-center gap-1 text-[11px] text-muted-foreground',
          isActive && 'text-brand',
        )}>
          <span className="relative">
            <Icon className="size-5" />
            {count > 0 && (' ')}
            {count > 0 && (
              <span className="absolute -top-1.5 -right-2.5 rounded-full bg-brand px-1 text-[10px] font-semibold text-brand-foreground">{count}</span>
            )}
          </span>
          {t(labelKey)}
        </NavLink>
        )
      })}
    </nav>
  )
}

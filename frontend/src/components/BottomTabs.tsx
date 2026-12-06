import { Compass, Dices, Home, MessageCircle, User, type LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { NavLink, useLocation } from 'react-router'
import { useCounts } from '@/api/conversations'
import { useAuth } from '@/auth/useAuth'
import { cn } from '@/lib/utils'
import { badgeCount, isHomeSection, type NavItem } from './navItems'

type Tab = { to: string; labelKey: string; icon: LucideIcon; end?: boolean; badge?: NavItem['badge']; center?: boolean }

/**
 * Telefon (<768px): ekranın altında 5 tab. Letterboxd kimi yalnız ikonlar; ortada yaşıl dairəvi "Çarx" — tətbiqin əsas əyləncəli hissəsi.
 * Axtarış və bildirişlər yuxarı başlıqdadır; rəylər və siyahılar "Lent" bölməsinin yuxarı tablarındadır (MobileHeader).
 */
export function BottomTabs() {
  const { t } = useTranslation()
  const counts = useCounts()
  const { user } = useAuth()
  const { pathname } = useLocation()
  const inHome = isHomeSection(pathname)

  const tabs: Tab[] = [
    { to: '/', labelKey: 'nav.home', icon: Home, end: true },
    { to: '/discover', labelKey: 'nav.discover', icon: Compass },
    { to: '/tonight', labelKey: 'nav.tonightShort', icon: Dices, center: true },
    { to: '/messages', labelKey: 'nav.messages', icon: MessageCircle, badge: 'messages' },
    { to: user ? `/u/${user.userName}` : '/profile', labelKey: 'nav.profile', icon: User },
  ]

  return (
    <nav aria-label={t('nav.bottom')}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">
      <div className="mx-auto flex h-14 max-w-md items-stretch">
        {tabs.map(({ to, labelKey, icon: Icon, end, badge, center }) => {
          const count = badgeCount(badge, counts.data)
          if (center) return (
            <NavLink key={to} to={to} aria-label={t('nav.tonight')} title={t(labelKey)}
              className="group flex flex-1 items-center justify-center">
              <span className="grid size-10 place-items-center rounded-full border-2 border-brand text-brand transition-transform group-active:scale-95 group-aria-[current=page]:bg-brand group-aria-[current=page]:text-brand-foreground">
                <Icon className="size-5" />
              </span>
            </NavLink>
          )
          return (
            <NavLink key={to} to={to} end={end} aria-label={count > 0 ? `${t(labelKey)} ${count}` : t(labelKey)} title={t(labelKey)}
              className={({ isActive }) => cn(
              'relative flex flex-1 items-center justify-center text-muted-foreground transition-colors active:text-foreground',
              (isActive || (to === '/' && inHome)) && 'text-foreground',
            )}>
              {({ isActive: exact }) => { const isActive = exact || (to === '/' && inHome); return (
                <>
                  <span className="relative">
                    <Icon className={cn('size-6', isActive && 'text-brand')} strokeWidth={isActive ? 2.3 : 1.7} />
                    {count > 0 && (
                      <span className="absolute -top-1.5 -right-2.5 min-w-4 rounded-full bg-brand px-1 text-center text-[10px] leading-4 font-semibold text-brand-foreground">{count}</span>
                    )}
                  </span>
                </>
              ) }}
            </NavLink>
          )
        })}
      </div>
    </nav>
  )
}

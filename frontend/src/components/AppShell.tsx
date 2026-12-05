import { Bell } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { ReactNode } from 'react'
import { Link, Outlet } from 'react-router'
import { useCounts } from '@/api/conversations'
import { useAuth } from '@/auth/useAuth'
import { BottomTabs } from './BottomTabs'
import { LanguageSwitcher } from './LanguageSwitcher'
import { Logo } from './Logo'
import { CONTAINER, TopNav } from './TopNav'

/** Çərçivə: kompüterdə yuxarıda başlıq menyusu (məzmun ortada, sabit en), telefonda yuxarıda loqo + altda tab menyusu. */
export function AppShell({ children }: { children?: ReactNode }) {
  const { t } = useTranslation()

  return (
    <div className="min-h-svh">
      <TopNav />
      <header className="flex h-14 items-center border-b border-border px-4 md:hidden">
        <Link to="/"><Logo /></Link>
        <div className="ml-auto flex items-center gap-1">
          <LanguageSwitcher />
          <MobileBell />
        </div>
      </header>
      <div className="flex min-h-[calc(100svh-3.5rem)] flex-col pb-20 md:min-h-[calc(100svh-4rem)] md:pb-0">
        <main className={`${CONTAINER} flex-1 py-6 md:py-10`}>
          {children ?? <Outlet />}
        </main>
        <footer className="px-4 py-6 text-center text-xs text-muted-foreground md:px-8">
          {t('tmdb.attribution')}
        </footer>
      </div>
      <BottomTabs />
    </div>
  )
}

/** Telefonda bildiriş zəngi yuxarı başlıqdadır (alt menyuda yer yoxdur). */
function MobileBell() {
  const { t } = useTranslation()
  const { status } = useAuth()
  const counts = useCounts()
  if (status !== 'authenticated') return null
  const unread = counts.data?.unreadNotifications ?? 0

  return (
    <Link to="/notifications" aria-label={t('nav.notifications')}
      className="relative flex size-11 items-center justify-center text-muted-foreground hover:text-foreground">
      <Bell className="size-5" />
      {unread > 0 && (
        <span className="absolute top-1.5 right-1 rounded-full bg-brand px-1 text-[10px] font-semibold text-brand-foreground">{unread}</span>
      )}
    </Link>
  )
}

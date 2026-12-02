import { useTranslation } from 'react-i18next'
import type { ReactNode } from 'react'
import { Link, Outlet } from 'react-router'
import { BottomTabs } from './BottomTabs'
import { Logo } from './Logo'
import { Sidebar } from './Sidebar'

/** Çərçivə: kompüterdə yan menyu, telefonda yuxarıda loqo + altda tab menyusu. */
export function AppShell({ children }: { children?: ReactNode }) {
  const { t } = useTranslation()

  return (
    <div className="min-h-svh">
      <Sidebar />
      <header className="flex h-14 items-center border-b border-border px-4 md:hidden">
        <Link to="/"><Logo /></Link>
      </header>
      <div className="flex min-h-[calc(100svh-3.5rem)] flex-col pb-20 md:ml-60 md:min-h-svh md:pb-0">
        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-6 md:px-8 md:py-10">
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

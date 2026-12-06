import type { ReactNode } from 'react'
import { Outlet } from 'react-router'
import { BottomTabs } from './BottomTabs'
import { MobileHeader } from './MobileHeader'
import { CONTAINER, TopNav } from './TopNav'

/** Çərçivə: kompüterdə yuxarıda başlıq menyusu (məzmun ortada, sabit en), telefonda yuxarıda yapışqan başlıq + altda 5 tab (ortada çarx). */
export function AppShell({ children }: { children?: ReactNode }) {
  return (
    <div className="min-h-svh">
      <TopNav />
      <MobileHeader />
      <div className="flex min-h-[calc(100svh-3.5rem)] flex-col pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:min-h-[calc(100svh-4rem)] md:pb-0">
        <main className={`${CONTAINER} flex-1 py-5 md:py-10`}>
          {children ?? <Outlet />}
        </main>
      </div>
      <BottomTabs />
    </div>
  )
}

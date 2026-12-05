import { ChevronLeft } from 'lucide-react'
import { useLayoutEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Outlet, useLocation } from 'react-router'
import { cn } from '@/lib/utils'
import { CinemaPanel } from './CinemaPanel'
import { LanguageSwitcher } from './LanguageSwitcher'
import { Logo } from './Logo'

/**
 * Giriş/qeydiyyat səhifələrinin ortaq çərçivəsi (route layout): solda "← Ana səhifə" + dil, sağda
 * imkan slaydları (mobildə gizlənir). Bütün auth route-ları bunun içindədir — /login ↔ /register
 * keçəndə panel yenidən qurulmur, slayd yerindən davam edir.
 */
export function AuthShell() {
  const { t } = useTranslation()
  return (
    <div className="min-h-svh lg:grid lg:grid-cols-2">
      <div className="flex min-h-svh flex-col px-6 py-6 sm:px-10">
        <div className="flex items-center justify-between">
          <Link to="/" className="inline-flex min-h-11 items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
            <ChevronLeft className="size-4" aria-hidden />{t('auth.backHome')}
          </Link>
          <LanguageSwitcher />
        </div>
        <Outlet />
      </div>
      <CinemaPanel className="sticky top-0 hidden h-svh lg:block lg:rounded-l-[28px]" />
    </div>
  )
}

/**
 * Səhifənin forma hissəsi: loqo, başlıq, (istəyə görə) "Daxil ol | Qeydiyyat" keçidi, forma.
 * Sahələrin hündürlüyü, yumru küncü və yaşıl fokus halqası buradan verilir — FormField başqa yerlərdə dəyişmir.
 */
export function AuthLayout({ title, subtitle, tabs = false, children }:
  { title: string; subtitle: string; tabs?: boolean; children: ReactNode }) {
  const { pathname } = useLocation()
  return (
    <div className="mx-auto my-auto w-full max-w-sm py-10">
      <Logo className="text-xl" />
      <div key={pathname} className="mt-5 animate-in duration-300 fade-in">
        <h1 className="text-3xl font-bold tracking-[-0.04em]">{title}</h1>
        <p className="mt-2 mb-7 text-sm text-muted-foreground">{subtitle}</p>
      </div>
      {tabs && <AuthTabs />}
      <div key={pathname}
        className="animate-in duration-300 fade-in slide-in-from-bottom-1 [&_input]:h-11 [&_input]:rounded-[10px] [&_input]:border-border [&_input]:bg-transparent [&_input]:px-3.5 [&_input]:text-sm dark:[&_input]:bg-transparent [&_input:focus-visible]:border-brand/60 [&_input:focus-visible]:ring-4 [&_input:focus-visible]:ring-brand/15 [&_input[aria-invalid=true]]:border-destructive [&_label]:text-sm [&_label]:font-medium">
        {children}
      </div>
    </div>
  )
}

const TAB_PATHS = ['/login', '/register'] as const
type TabState = { authTabFrom?: number } | null

/**
 * "Daxil ol | Qeydiyyat" keçidi — /login ↔ /register (?next= saxlanılır).
 * Açıq fon (göstərici) əvvəlki tabın yerindən başlayıb yenisinə sürüşür: hər səhifə öz AuthTabs-ını
 * qurduğu üçün əvvəlki tab route state ilə ötürülür.
 */
function AuthTabs() {
  const { t } = useTranslation()
  const { pathname, search, state } = useLocation()
  const active = Math.max(0, TAB_PATHS.indexOf(pathname as (typeof TAB_PATHS)[number]))
  const from = (state as TabState)?.authTabFrom
  const [shown, setShown] = useState(from ?? active)
  // Çəkilişdən əvvəl köhnə yerdə göstərib növbəti kadrda yeni yerə keçiririk → transition işləyir
  useLayoutEffect(() => {
    const id = requestAnimationFrame(() => setShown(active))
    return () => cancelAnimationFrame(id)
  }, [active])

  const labels = [t('auth.tabLogin'), t('auth.tabRegister')]
  return (
    <nav aria-label={t('auth.tabsLabel')} className="relative mb-7 grid grid-cols-2 rounded-xl border border-border p-1">
      <span aria-hidden="true"
        className="absolute inset-y-1 left-1 w-[calc(50%-4px)] rounded-lg bg-foreground transition-transform duration-300 ease-out motion-reduce:transition-none"
        style={{ transform: `translateX(${shown * 100}%)` }} />
      {TAB_PATHS.map((to, i) => (
        <Link key={to} to={`${to}${search}`} replace state={{ authTabFrom: active }}
          aria-current={i === active ? 'page' : undefined}
          className={cn('relative z-10 flex h-9 items-center justify-center rounded-lg text-sm font-medium transition-colors duration-300',
            i === shown ? 'text-background' : 'text-muted-foreground hover:text-foreground')}>
          {labels[i]}
        </Link>
      ))}
    </nav>
  )
}

/** Giriş/qeydiyyat göndər düyməsi: tam en, tünd temada ağ, açıq temada qara */
export const authSubmitClass = 'mt-2 h-11 w-full rounded-[10px] bg-foreground text-sm font-semibold text-background hover:bg-foreground/90'

/** Formanın altındakı "Hesabın yoxdur? / Artıq hesabın var?" sətri */
export const authSwitchClass = 'mt-8 border-t border-border pt-6 text-center text-sm text-muted-foreground'

import { Bell, LogIn, LogOut, Menu, Moon, Search, Settings, Sun } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink, useLocation, useNavigate } from 'react-router'
import { useCounts } from '@/api/conversations'
import { useAuth } from '@/auth/useAuth'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useTheme } from '@/hooks/useTheme'
import { currentLanguage, LANGUAGE_NAMES, LANGUAGES, setLanguage } from '@/i18n'
import { cn } from '@/lib/utils'
import { LanguageFlag } from './LanguageFlag'
import { LanguageSwitcher } from './LanguageSwitcher'
import { HOME_SECTION, isHomeSection } from './navItems'
import { Logo } from './Logo'

const iconBtn = 'relative grid size-10 place-items-center rounded-full text-muted-foreground transition-colors hover:text-foreground active:bg-card aria-[current=page]:text-foreground'

/**
 * Telefon (<768px): yuxarıda yapışqan başlıq — loqo, axtarış, bildirişlər və "daha çox" menyusu.
 * Ana bölmədə (lent, rəylər, siyahılar) altında Letterboxd kimi tablar görünür.
 */
export function MobileHeader() {
  const { t } = useTranslation()
  const { status } = useAuth()
  const authed = status === 'authenticated'

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 pt-[env(safe-area-inset-top)] backdrop-blur-xl md:hidden">
      <div className="flex h-14 items-center gap-1 px-3">
        <Link to="/" className="px-1"><Logo /></Link>
        <div className="ml-auto flex items-center">
          <NavLink to="/search" aria-label={t('nav.search')} className={iconBtn}><Search className="size-5" /></NavLink>
          {authed ? (
            <>
              <MobileBell />
              <MoreMenu />
            </>
          ) : (
            <>
              <LanguageSwitcher compact className="mx-1" />
              <Link to="/login" className="ml-1 flex min-h-10 items-center gap-1.5 rounded-full bg-foreground px-3.5 text-sm font-semibold text-background">
                <LogIn className="size-4" />{t('nav.login')}
              </Link>
            </>
          )}
        </div>
      </div>
      <SectionTabs />
    </header>
  )
}

function SectionTabs() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  if (!isHomeSection(pathname)) return null
  const path = pathname.replace(/\/+$/, '') || '/'
  const active = Math.max(0, HOME_SECTION.findIndex(s => s.to === path))

  // Letterboxd kimi kiçik seqment: seçili fon ("pill") tablar arasında yumşaq sürüşür.
  return (
    <nav aria-label={t('nav.sections')} className="px-3 pb-2">
      <div className="relative flex h-8 rounded-[9px] bg-card p-0.5">
        <span aria-hidden
          className="absolute inset-y-0.5 left-0.5 rounded-[7px] bg-accent shadow-sm transition-transform duration-300 ease-[cubic-bezier(.3,.7,.2,1)] motion-reduce:transition-none"
          style={{ width: `calc((100% - 4px) / ${HOME_SECTION.length})`, transform: `translateX(${active * 100}%)` }} />
        {HOME_SECTION.map(({ to, labelKey }) => (
          <NavLink key={to} to={to} end
            className={({ isActive }) => cn(
              'relative z-10 flex flex-1 items-center justify-center text-[13px] font-semibold tracking-tight transition-colors duration-300',
              isActive ? 'text-foreground' : 'text-muted-foreground active:text-foreground',
            )}>
            {t(labelKey)}
          </NavLink>
        ))}
      </div>
    </nav>
  )
}

function MobileBell() {
  const { t } = useTranslation()
  const counts = useCounts()
  const unread = counts.data?.unreadNotifications ?? 0
  return (
    <NavLink to="/notifications" aria-label={t('nav.notifications')} className={iconBtn}>
      <Bell className="size-5" />
      {unread > 0 && (
        <span className="absolute top-1 right-0.5 min-w-4 rounded-full bg-brand px-1 text-center text-[10px] leading-4 font-semibold text-brand-foreground">{unread}</span>
      )}
    </NavLink>
  )
}

const row = 'min-h-11 gap-3 rounded-lg px-3 text-[15px]'

/** Hesab işləri: ayarlar, dil, tema, çıxış. (Siyahılar yuxarıdakı tablardadır.) */
function MoreMenu() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { logout } = useAuth()
  const [theme, setTheme] = useTheme()
  const current = currentLanguage()

  const signOut = async () => {
    try { await logout() } finally { navigate('/login') }
  }

  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger aria-label={t('nav.more')} className={cn(iconBtn, 'outline-none data-[state=open]:bg-card data-[state=open]:text-foreground')}>
        <Menu className="size-5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="w-60 rounded-xl p-1.5">
        <Item icon={<Settings />} onSelect={() => navigate('/settings')}>{t('userMenu.settings')}</Item>
        <Item icon={theme === 'dark' ? <Sun /> : <Moon />}
          onSelect={e => { e.preventDefault(); setTheme(theme === 'dark' ? 'light' : 'dark') }}>
          {t(theme === 'dark' ? 'theme.toLight' : 'theme.toDark')}
        </Item>
        <DropdownMenuSeparator className="my-1.5" />
        <div className="flex gap-1 px-1 pb-1">
          {LANGUAGES.map(lng => (
            <button key={lng} type="button" lang={lng} aria-label={LANGUAGE_NAMES[lng]} aria-pressed={lng === current}
              onClick={() => setLanguage(lng)}
              className={cn('flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-lg text-sm font-semibold uppercase transition-colors',
                lng === current ? 'bg-accent text-foreground' : 'text-muted-foreground hover:bg-accent/60')}>
              <LanguageFlag lang={lng} />{lng}
            </button>
          ))}
        </div>
        <DropdownMenuSeparator className="my-1.5" />
        <Item icon={<LogOut />} onSelect={() => void signOut()}>{t('auth.logout')}</Item>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

function Item({ icon, children, onSelect }: { icon: ReactNode; children: ReactNode; onSelect: (e: Event) => void }) {
  return (
    <DropdownMenuItem className={cn(row, '[&_svg]:size-[18px] [&_svg]:text-muted-foreground')} onSelect={onSelect}>
      {icon}{children}
    </DropdownMenuItem>
  )
}

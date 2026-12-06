import { Bell, ListVideo, LogIn, LogOut, Menu, Moon, Search, Settings, Sun } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink, useNavigate } from 'react-router'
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
import { Logo } from './Logo'

const iconBtn = 'relative grid size-10 place-items-center rounded-full text-muted-foreground transition-colors hover:text-foreground active:bg-card aria-[current=page]:text-foreground'

/** Telefon (<768px): yuxarıda yapışqan başlıq — loqo, axtarış, bildirişlər və "daha çox" menyusu. */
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
    </header>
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

/** Alt menyuya sığmayanlar: siyahılar, ayarlar, dil, tema, çıxış. */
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
        <Item icon={<ListVideo />} onSelect={() => navigate('/lists')}>{t('nav.lists')}</Item>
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

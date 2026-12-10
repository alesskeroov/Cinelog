import { LogIn } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, NavLink } from 'react-router'
import { useCounts } from '@/api/conversations'
import { useAuth } from '@/auth/useAuth'
import { useIsHeroNav } from '@/lib/heroNav'
import { cn } from '@/lib/utils'
import { Logo } from './Logo'
import { NotificationsBell } from './NotificationsBell'
import { badgeCount, navItems } from './navItems'
import { PreferencesMenu } from './PreferencesMenu'
import { UserMenu } from './UserMenu'

/** Bütün səhifələrin ortaq eni: başlıq və məzmun eyni sütunda düzülür (simmetriya). */
export const CONTAINER = 'mx-auto w-full max-w-6xl px-4 md:px-8'

/** Böyük hərflə yazılan bölmələr; bildirişlər və axtarış sağda ikon kimidir. */
const TEXT_LINKS = ['/', '/discover', '/lists', '/tonight', '/messages']

const textLink = 'relative inline-flex whitespace-nowrap h-10 items-center text-[13px] font-bold tracking-[0.08em] uppercase transition-colors'
const iconLink = 'relative grid size-10 place-items-center rounded-full transition-colors'

/**
 * Kompüter (≥768px): yuxarıda başlıq. Solda böyük loqo; sağda bir sırada hesab menyusu,
 * BÖYÜK HƏRFLİ bölmələr, ikonlar (bildirişlər, axtarış) və dil seçicisi.
 */
export function TopNav() {
  const { t } = useTranslation()
  const counts = useCounts()
  const { status, user } = useAuth()
  const items = navItems(user?.userName).filter(i => i.labelKey !== 'nav.profile')
  const textItems = items.filter(i => TEXT_LINKS.includes(i.to))
  const iconItems = items.filter(i => !TEXT_LINKS.includes(i.to)).reverse() // bildirişlər, sonra axtarış
  const authed = status === 'authenticated' && !!user
  const hero = useIsHeroNav()
  const scrolled = useScrolled(hero)
  const clear = hero && !scrolled

  return (
    <header className={cn(
      'sticky top-0 z-40 hidden text-foreground transition-colors duration-300 md:block',
      // Arxa plan şəkli başlığın altından başlasın: başlıq yer tutmur
      hero && '-mb-[4.5rem]',
      // Şəffaf rejimdə alt xətt yoxdur — kölgə (box-shadow) ilə çəkilir ki, hündürlük dəyişməsin
      clear
        ? 'dark bg-transparent bg-gradient-to-b from-black/70 via-black/35 to-transparent'
        : 'bg-background/90 shadow-[0_1px_0_var(--border)] backdrop-blur',
    )}>
      <div className={cn(CONTAINER, 'flex h-[4.5rem] items-center gap-6')}>
        <Link to="/" className="shrink-0"><Logo className="text-2xl" /></Link>

        <div className="ml-auto flex items-center gap-5 lg:gap-6">
          {authed && <UserMenu user={user} transparent={clear} />}

          <nav aria-label={t('nav.main')} className="flex items-center gap-5 lg:gap-6">
            {textItems.map(({ to, labelKey, end, badge }) => {
              const count = badgeCount(badge, counts.data)
              return (
                <NavLink key={to} to={to} end={end} className={({ isActive }) => cn(
                  textLink, isActive ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
                )}>
                  {t(labelKey)}
                  {count > 0 && ' '}
                  {count > 0 && (
                    <span className="ml-1.5 rounded-full bg-brand px-1.5 text-[10px] leading-4 tracking-normal text-brand-foreground">{count}</span>
                  )}
                </NavLink>
              )
            })}
            <span className="flex items-center gap-1">
              {iconItems.map(({ to, labelKey, icon: Icon, end, badge }) => {
                const count = badgeCount(badge, counts.data)
                if (badge === 'notifications') return <NotificationsBell key={to} count={count} className={iconLink} />
                return (
                  <NavLink key={to} to={to} end={end} title={t(labelKey)}
                    aria-label={count > 0 ? `${t(labelKey)} ${count}` : t(labelKey)}
                    className={({ isActive }) => cn(iconLink, isActive ? 'text-foreground' : 'text-muted-foreground hover:text-foreground')}>
                    <Icon className="size-5" />
                    {count > 0 && (
                      <span className="absolute top-0.5 right-0 rounded-full bg-brand px-1 text-[10px] leading-4 font-semibold text-brand-foreground">{count}</span>
                    )}
                  </NavLink>
                )
              })}
            </span>
          </nav>

          {/* Dil + tema (ana səhifədəki kimi). 768–1023px-də başlığa sığmır — orada dil hesab menyusundadır, tema isə Ayarlarda */}
          {authed && <PreferencesMenu transparent={clear} className="hidden lg:flex" />}

          {!authed && (
            <div className="flex items-center gap-2">
              <PreferencesMenu transparent={clear} />
              <Link to="/login" className="flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-medium hover:bg-card">
                <LogIn className="size-4" />{t('nav.login')}
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  )
}

/** Şəkil başlığın altından çıxanda başlıq yenidən adi (bərk) fonuna qayıdır. */
function useScrolled(enabled: boolean) {
  const [scrolled, setScrolled] = useState(false)
  useEffect(() => {
    if (!enabled) return
    const onScroll = () => setScrolled(window.scrollY > 160)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [enabled])
  return enabled && scrolled
}

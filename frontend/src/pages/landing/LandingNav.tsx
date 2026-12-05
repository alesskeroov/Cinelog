import { Menu } from 'lucide-react'
import { useEffect, useState, type MouseEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import { Logo } from '@/components/Logo'
import { ThemeToggle } from '@/components/ThemeToggle'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { cn } from '@/lib/utils'
import { container } from './HowItWorks'

/** Səhifədəki bölmələr — sıra səhifədəki sıra ilə eynidir */
const SECTIONS = [
  { id: 'how', labelKey: 'landing.navHow' },
  { id: 'about', labelKey: 'landing.navAbout' },
  { id: 'faq', labelKey: 'landing.navFaq' },
] as const

/** Ekranın yuxarı hissəsində hansı bölmənin olduğunu izləyir (menyuda vurğulamaq üçün). */
function useActiveSection() {
  const [active, setActive] = useState<string | null>(null)
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return
    const visible = new Set<string>()
    const observer = new IntersectionObserver(entries => {
      for (const e of entries) {
        if (e.isIntersecting) visible.add(e.target.id)
        else visible.delete(e.target.id)
      }
      setActive(SECTIONS.find(s => visible.has(s.id))?.id ?? null)
    }, { rootMargin: '-35% 0px -55% 0px' })
    for (const { id } of SECTIONS) {
      const el = document.getElementById(id)
      if (el) observer.observe(el)
    }
    return () => observer.disconnect()
  }, [])
  return active
}

/** scrolled: başlığa fon/alt xətt verilsin; nearTop: hələ ilk ekrandayıq ("Ana səhifə" aktivdir). */
function useScrolled() {
  const [state, setState] = useState({ scrolled: false, nearTop: true })
  useEffect(() => {
    const onScroll = () => {
      const scrolled = window.scrollY > 8
      const nearTop = window.scrollY < window.innerHeight / 2
      setState(s => (s.scrolled === scrolled && s.nearTop === nearTop ? s : { scrolled, nearTop }))
    }
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  return state
}

/** Səhifənin ən başına yumşaq sürüşdürür və ünvandakı #bölmə hissəsini silir. */
function scrollToTop(e: MouseEvent) {
  e.preventDefault()
  window.scrollTo({ top: 0, behavior: 'smooth' })
  if (window.location.hash) history.replaceState(null, '', window.location.pathname + window.location.search)
}

/**
 * Qonaq ana səhifəsinin başlığı — üç zona:
 * solda loqo · ortada bölmə keçidləri (kapsul içində, aktiv bölmə vurğulanır) ·
 * sağda ayarlar (dil, tema) | ayırıcı | Daxil ol + Qeydiyyat.
 * Dar ekranda bölmə keçidləri sağdakı "Menyu" düyməsinə köçür.
 */
export function LandingNav() {
  const { t } = useTranslation()
  const active = useActiveSection()
  const { scrolled, nearTop } = useScrolled()
  const homeActive = !active && nearTop
  const linkClass = (on: boolean) => cn('flex h-9 items-center rounded-full px-4 whitespace-nowrap transition-colors',
    on ? 'bg-foreground/10 text-foreground' : 'text-muted-foreground hover:text-foreground')

  return (
    <header className={cn('sticky top-0 z-30 border-b transition-colors duration-300',
      scrolled ? 'border-foreground/10 bg-background/80 backdrop-blur-md' : 'border-transparent')}>
      <div className={cn(container, 'grid h-[4.5rem] grid-cols-[1fr_auto] items-center gap-4 lg:grid-cols-[1fr_auto_1fr]')}>
        <Link to="/" onClick={scrollToTop} className="flex min-h-11 items-center justify-self-start"><Logo className="text-xl" /></Link>

        <nav aria-label={t('nav.main')}
          className="hidden items-center gap-1 rounded-full border border-foreground/10 bg-foreground/[0.03] p-1 text-sm lg:flex">
          <a href="/" onClick={scrollToTop} aria-current={homeActive ? 'location' : undefined} className={linkClass(homeActive)}>
            {t('landing.navHome')}
          </a>
          {SECTIONS.map(({ id, labelKey }) => (
            <a key={id} href={`#${id}`} aria-current={active === id ? 'location' : undefined} className={linkClass(active === id)}>
              {t(labelKey)}
            </a>
          ))}
        </nav>

        <div className="flex items-center justify-self-end">
          {/* Ayarlar */}
          <div className="flex items-center">
            <LanguageSwitcher />
            <span className="hidden sm:block"><ThemeToggle /></span>
          </div>

          <span aria-hidden className="mx-2 h-5 w-px bg-foreground/15 sm:mx-3" />

          {/* Hesab */}
          <div className="flex items-center gap-2">
            <Link to="/login" className="flex min-h-10 items-center rounded-full px-3 text-sm font-medium whitespace-nowrap hover:bg-foreground/5">
              {t('landing.login')}
            </Link>
            <Link to="/register"
              className="hidden min-h-10 items-center rounded-full bg-foreground px-4 text-sm font-semibold whitespace-nowrap text-background hover:bg-foreground/90 sm:flex">
              {t('landing.navRegister')}
            </Link>
          </div>

          {/* Dar ekran: bölmələr menyusu */}
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger aria-label={t('landing.navMenu')}
              className="ml-1 grid size-10 place-items-center rounded-full text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 lg:hidden">
              <Menu className="size-5" aria-hidden />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="min-w-48">
              <DropdownMenuItem asChild><a href="/" onClick={scrollToTop}>{t('landing.navHome')}</a></DropdownMenuItem>
              {SECTIONS.map(({ id, labelKey }) => (
                <DropdownMenuItem key={id} asChild><a href={`#${id}`}>{t(labelKey)}</a></DropdownMenuItem>
              ))}
              <DropdownMenuSeparator className="sm:hidden" />
              <DropdownMenuItem className="sm:hidden" asChild><Link to="/register">{t('landing.navRegister')}</Link></DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}

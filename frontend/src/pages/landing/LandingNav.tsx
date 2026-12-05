import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { LanguageSwitcher } from '@/components/LanguageSwitcher'
import { Logo } from '@/components/Logo'
import { container } from './HowItWorks'

export function LandingNav() {
  const { t } = useTranslation()
  return (
    <header className="relative z-20">
      <div className={`${container} flex items-center justify-between py-5`}>
        <Link to="/" className="min-h-11 content-center"><Logo className="text-xl" /></Link>
        <nav className="flex items-center gap-1 text-sm sm:gap-2">
          <a href="#about" className="hidden min-h-11 content-center px-3 text-muted-foreground hover:text-foreground md:block">{t('landing.navAbout')}</a>
          <a href="#how" className="hidden min-h-11 content-center px-3 text-muted-foreground hover:text-foreground md:block">{t('landing.navHow')}</a>
          <LanguageSwitcher />
          <Link to="/login" className="min-h-11 content-center px-3 font-medium">{t('landing.login')}</Link>
          <Link to="/register"
            className="hidden min-h-11 content-center rounded-full border border-foreground/15 px-4 font-medium hover:bg-foreground/5 sm:block">
            {t('landing.navRegister')}
          </Link>
        </nav>
      </div>
    </header>
  )
}

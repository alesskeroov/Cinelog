import { LogOut } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { useAuth } from '@/auth/useAuth'
import { ThemeToggle } from '@/components/ThemeToggle'
import { Button } from '@/components/ui/button'

/** Hələlik: ad, tema və çıxış (telefonda yan menyu yoxdur, bunlar burada olmalıdır). Dilim 2-də tam profil. */
export function ProfilePage() {
  const { t } = useTranslation()
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  return (
    <section>
      <h1 className="text-2xl font-semibold">{t('profile.title')}</h1>
      <div className="mt-6 flex flex-col gap-4 rounded-2xl border border-border bg-card p-6">
        <div className="flex items-center gap-4">
          <span className="flex size-14 items-center justify-center rounded-full bg-accent text-xl font-medium">
            {user?.displayName.charAt(0).toUpperCase()}
          </span>
          <div>
            <p className="font-medium">{user?.displayName}</p>
            <p className="text-sm text-muted-foreground">@{user?.userName}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <ThemeToggle withLabel />
          <Button variant="ghost" className="min-h-11" onClick={async () => { await logout(); navigate('/login') }}>
            <LogOut />{t('auth.logout')}
          </Button>
        </div>
      </div>
    </section>
  )
}

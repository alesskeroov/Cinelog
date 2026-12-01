import { Moon, Sun } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { applyTheme, getInitialTheme, type Theme } from '@/lib/theme'

export function ThemeToggle({ withLabel = false }: { withLabel?: boolean }) {
  const { t } = useTranslation()
  const [theme, setTheme] = useState<Theme>(getInitialTheme)
  const next: Theme = theme === 'dark' ? 'light' : 'dark'
  const label = t(next === 'dark' ? 'theme.toDark' : 'theme.toLight')

  const toggle = () => {
    applyTheme(next)
    setTheme(next)
  }

  return (
    <Button variant="ghost" size={withLabel ? 'default' : 'icon'} onClick={toggle} aria-label={label}
      className="min-h-11 justify-start">
      {theme === 'dark' ? <Sun /> : <Moon />}
      {withLabel && label}
    </Button>
  )
}

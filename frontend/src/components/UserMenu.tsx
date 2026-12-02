import { ChevronsUpDown, LogOut, Moon, Settings, Sun, User } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import type { UserDto } from '@/api/types'
import { useAuth } from '@/auth/useAuth'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { applyTheme, getInitialTheme, type Theme } from '@/lib/theme'
import { Avatar } from './Avatar'

/** Sol aşağıda: ada basanda hesab menyusu (Profilim, Ayarlar, Tema, Çıxış). */
export function UserMenu({ user }: { user: UserDto }) {
  const { t } = useTranslation()
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [theme, setTheme] = useState<Theme>(getInitialTheme)
  const next: Theme = theme === 'dark' ? 'light' : 'dark'

  const signOut = async () => {
    try {
      await logout()
    } finally {
      navigate('/login')
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex min-h-12 w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-card focus-visible:outline-2 focus-visible:outline-ring">
        <Avatar name={user.displayName} src={user.avatarUrl} size="sm" />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-medium">{user.displayName}</span>
          <span className="block truncate text-xs text-muted-foreground">@{user.userName}</span>
        </span>
        <ChevronsUpDown className="size-4 text-muted-foreground" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent side="top" align="start" className="w-56">
        <DropdownMenuItem onSelect={() => navigate(`/u/${user.userName}`)}><User />{t('userMenu.profile')}</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => navigate('/settings')}><Settings />{t('userMenu.settings')}</DropdownMenuItem>
        <DropdownMenuItem onSelect={e => { e.preventDefault(); applyTheme(next); setTheme(next) }}>
          {next === 'dark' ? <Moon /> : <Sun />}{t(next === 'dark' ? 'theme.toDark' : 'theme.toLight')}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void signOut()} className="text-destructive focus:text-destructive">
          <LogOut />{t('auth.logout')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

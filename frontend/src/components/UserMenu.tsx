import { ChevronDown, LogOut, Moon, Settings, Sun, User } from 'lucide-react'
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

/** Yuxarı başlığın sağında: avatara basanda hesab menyusu (Profilim, Ayarlar, Tema, Çıxış). */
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
      <DropdownMenuTrigger aria-label={`${user.displayName} @${user.userName}`} className="group flex min-h-10 items-center gap-2 rounded-full py-1 pr-1 pl-1 text-left text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring data-[state=open]:text-foreground">
        <Avatar name={user.displayName} src={user.avatarUrl} size="sm" className="ring-1 ring-border" />
        <span lang="en" className="hidden max-w-36 truncate text-[13px] font-bold tracking-wider uppercase lg:inline">{user.userName}</span>
        <ChevronDown className="size-4 transition-transform group-data-[state=open]:rotate-180" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent side="bottom" align="start" className="w-56">
        <div className="px-2 py-1.5 text-sm font-medium">{user.displayName}</div>
        <DropdownMenuSeparator />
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

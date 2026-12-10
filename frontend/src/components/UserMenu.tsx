import { ChevronDown } from 'lucide-react'
import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import type { UserDto } from '@/api/types'
import { useAuth } from '@/auth/useAuth'
import { useTheme } from '@/hooks/useTheme'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { currentLanguage, LANGUAGE_NAMES, LANGUAGES, setLanguage } from '@/i18n'
import { cn } from '@/lib/utils'
import { Avatar } from './Avatar'
import { LanguageFlag } from './LanguageFlag'

/** Siçan çıxandan sonra menyu bu qədər gözləyib bağlanır (düymədən menyuya keçmək üçün). */
const CLOSE_DELAY = 150

/** Menyu sətirləri: sadə mətn, üzərinə gələndə açıq fon. */
const item = 'rounded-none px-4 py-2 text-sm text-muted-foreground focus:bg-accent focus:text-foreground'

/**
 * Yuxarı başlığın sağında hesab menyusu. Siçanı üzərinə gətirəndə özü açılır;
 * açıq olanda düymə və menyu bir bitişik panel kimi görünür.
 */
export function UserMenu({ user }: { user: UserDto }) {
  const { t } = useTranslation()
  const { logout } = useAuth()
  const navigate = useNavigate()
  const [theme, setTheme] = useTheme()

  const [open, setOpen] = useState(false)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const closeTimer = useRef<number | undefined>(undefined)
  const cancelClose = () => window.clearTimeout(closeTimer.current)
  const hoverOpen = () => { cancelClose(); setOpen(true) }
  const hoverClose = () => { cancelClose(); closeTimer.current = window.setTimeout(() => setOpen(false), CLOSE_DELAY) }
  useEffect(() => cancelClose, [])

  // Yalnız siçan üçün: toxunuş ekranında hover yoxdur, orada adi basma işləyir.
  const onEnter = (e: PointerEvent) => { if (e.pointerType === 'mouse') hoverOpen() }
  const onLeave = (e: PointerEvent) => { if (e.pointerType === 'mouse') hoverClose() }

  const signOut = async () => {
    try {
      await logout()
    } finally {
      navigate('/login')
    }
  }

  return (
    <DropdownMenu open={open} onOpenChange={setOpen} modal={false}>
      <DropdownMenuTrigger ref={triggerRef}
        aria-label={`${user.displayName} @${user.userName}`}
        onPointerEnter={onEnter} onPointerLeave={onLeave}
        // Siçanla basmaq həmişə açır (hover onsuz da açıb ola bilər — bağlamasın)
        onPointerDown={e => { if (e.pointerType === 'mouse') { e.preventDefault(); hoverOpen() } }}
        className="group flex min-h-10 items-center gap-2 rounded-xl py-1 pr-2 pl-1 text-left text-muted-foreground transition-colors hover:text-foreground outline-none focus-visible:bg-card focus-visible:text-foreground data-[state=open]:rounded-b-none data-[state=open]:bg-card data-[state=open]:text-foreground">
        <Avatar name={user.displayName} src={user.avatarUrl} size="sm" className="ring-1 ring-border" />
        <span lang="en" className="hidden max-w-36 truncate text-[13px] font-bold tracking-wider uppercase lg:inline">{user.userName}</span>
        <ChevronDown className="size-4 transition-transform group-data-[state=open]:rotate-180" aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent side="bottom" align="start" sideOffset={0}
        onPointerEnter={onEnter} onPointerLeave={onLeave}
        // Düyməyə basmaq/fokus "kənar" sayılıb menyunu bağlamasın
        onInteractOutside={e => { if (triggerRef.current?.contains(e.target as Node)) e.preventDefault() }}
        className="w-auto min-w-48 rounded-xl rounded-tl-none border-t border-border bg-card p-0 py-1.5 shadow-xl ring-0 data-open:zoom-in-100">
        <DropdownMenuItem className={item} onSelect={() => navigate(`/u/${user.userName}`)}>{t('userMenu.profile')}</DropdownMenuItem>
        <DropdownMenuItem className={item} onSelect={() => navigate('/settings')}>{t('userMenu.settings')}</DropdownMenuItem>
        {user.role === 'Admin' && (
          <DropdownMenuItem className={item} onSelect={() => navigate('/admin')}>{t('userMenu.admin')}</DropdownMenuItem>
        )}
        <DropdownMenuSeparator className="mx-0 my-1.5" />
        {/* Dar kompüter ekranında (lg-dən kiçik) başlıqdakı dil/tema menyusu gizlənir — onlar buradan dəyişilir */}
        <DropdownMenuItem className={cn(item, 'lg:hidden')} onSelect={e => { e.preventDefault(); setTheme(theme === 'dark' ? 'light' : 'dark') }}>
          {t(theme === 'dark' ? 'theme.toLight' : 'theme.toDark')}
        </DropdownMenuItem>
        {LANGUAGES.filter(lng => lng !== currentLanguage()).map(lng => (
          <DropdownMenuItem key={lng} lang={lng} className={cn(item, 'gap-2.5 lg:hidden')} onSelect={e => { e.preventDefault(); setLanguage(lng) }}>
            <LanguageFlag lang={lng} />{LANGUAGE_NAMES[lng]}
          </DropdownMenuItem>
        ))}
        <DropdownMenuItem className={item} onSelect={() => void signOut()}>{t('auth.logout')}</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

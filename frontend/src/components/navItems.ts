import { Compass, MessageCircle, Search, User, type LucideIcon } from 'lucide-react'

export type NavItem = { to: string; labelKey: string; icon: LucideIcon; end?: boolean }

/** Menyu. "Profil" daxil olmuş istifadəçinin öz səhifəsinə aparır. */
export function navItems(userName?: string | null): NavItem[] {
  return [
    { to: '/', labelKey: 'nav.discover', icon: Compass, end: true },
    { to: '/search', labelKey: 'nav.search', icon: Search },
    { to: '/messages', labelKey: 'nav.messages', icon: MessageCircle },
    { to: userName ? `/u/${userName}` : '/profile', labelKey: 'nav.profile', icon: User },
  ]
}

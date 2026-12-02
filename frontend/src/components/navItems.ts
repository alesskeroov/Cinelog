import { Compass, Home, ListVideo, MessageCircle, Search, User, type LucideIcon } from 'lucide-react'

export type NavItem = { to: string; labelKey: string; icon: LucideIcon; end?: boolean }

/** Menyu. "Profil" daxil olmuş istifadəçinin öz səhifəsinə aparır. */
export function navItems(userName?: string | null): NavItem[] {
  return [
    { to: '/', labelKey: 'nav.home', icon: Home, end: true },
    { to: '/discover', labelKey: 'nav.discover', icon: Compass },
    { to: '/search', labelKey: 'nav.search', icon: Search },
    { to: '/lists', labelKey: 'nav.lists', icon: ListVideo },
    { to: '/messages', labelKey: 'nav.messages', icon: MessageCircle },
    { to: userName ? `/u/${userName}` : '/profile', labelKey: 'nav.profile', icon: User },
  ]
}

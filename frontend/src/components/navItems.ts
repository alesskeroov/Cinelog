import { Compass, MessageCircle, Search, User, type LucideIcon } from 'lucide-react'

export type NavItem = { to: string; labelKey: string; icon: LucideIcon; end?: boolean }

export const NAV_ITEMS: NavItem[] = [
  { to: '/', labelKey: 'nav.discover', icon: Compass, end: true },
  { to: '/search', labelKey: 'nav.search', icon: Search },
  { to: '/messages', labelKey: 'nav.messages', icon: MessageCircle },
  { to: '/profile', labelKey: 'nav.profile', icon: User },
]

import { Bell, Compass, Dices, Home, ListVideo, MessageCircle, NotebookText, Search, User, type LucideIcon } from 'lucide-react'
import type { CountsDto } from '@/api/types'

export type NavItem = {
  to: string
  labelKey: string
  icon: LucideIcon
  end?: boolean
  /** Hansı sayğac nişanı göstərilsin. */
  badge?: 'messages' | 'notifications'
  /** Telefonda alt menyuda yox (yer azdır) — zəng yuxarı başlıqdadır. */
  desktopOnly?: boolean
}

/** Menyu. "Profil" daxil olmuş istifadəçinin öz səhifəsinə aparır. */
export function navItems(userName?: string | null): NavItem[] {
  return [
    { to: '/', labelKey: 'nav.home', icon: Home, end: true },
    { to: '/discover', labelKey: 'nav.discover', icon: Compass },
    { to: '/search', labelKey: 'nav.search', icon: Search },
    { to: '/lists', labelKey: 'nav.lists', icon: ListVideo },
    { to: '/reviews', labelKey: 'nav.reviews', icon: NotebookText, desktopOnly: true },
    // Telefonda alt menyuda yer yoxdur — orada ana səhifədəki düymə ilə açılır
    { to: '/tonight', labelKey: 'nav.tonight', icon: Dices, desktopOnly: true },
    { to: '/messages', labelKey: 'nav.messages', icon: MessageCircle, badge: 'messages' },
    { to: '/notifications', labelKey: 'nav.notifications', icon: Bell, badge: 'notifications', desktopOnly: true },
    { to: userName ? `/u/${userName}` : '/profile', labelKey: 'nav.profile', icon: User },
  ]
}

/** Nişandakı rəqəm: mesajlar = sorğular + oxunmamış mesajlar; bildirişlər = oxunmamış bildirişlər. */
export function badgeCount(badge: NavItem['badge'], counts: CountsDto | undefined): number {
  if (!counts || !badge) return 0
  return badge === 'messages' ? counts.pendingRequests + counts.unreadMessages : counts.unreadNotifications
}

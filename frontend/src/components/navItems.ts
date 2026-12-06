import { Bell, Compass, Dices, Home, ListVideo, MessageCircle, Search, User, type LucideIcon } from 'lucide-react'
import type { CountsDto } from '@/api/types'

export type NavItem = {
  to: string
  labelKey: string
  icon: LucideIcon
  end?: boolean
  /** Hansı sayğac nişanı göstərilsin. */
  badge?: 'messages' | 'notifications'
}

/** Kompüter menyusu (telefonun öz tabları BottomTabs-dadır). "Profil" daxil olmuş istifadəçinin öz səhifəsinə aparır. */
export function navItems(userName?: string | null): NavItem[] {
  return [
    { to: '/', labelKey: 'nav.home', icon: Home, end: true },
    { to: '/discover', labelKey: 'nav.discover', icon: Compass },
    { to: '/search', labelKey: 'nav.search', icon: Search },
    { to: '/lists', labelKey: 'nav.lists', icon: ListVideo },
    { to: '/tonight', labelKey: 'nav.tonight', icon: Dices },
    { to: '/messages', labelKey: 'nav.messages', icon: MessageCircle, badge: 'messages' },
    { to: '/notifications', labelKey: 'nav.notifications', icon: Bell, badge: 'notifications' },
    { to: userName ? `/u/${userName}` : '/profile', labelKey: 'nav.profile', icon: User },
  ]
}

/** Nişandakı rəqəm: mesajlar = sorğular + oxunmamış mesajlar; bildirişlər = oxunmamış bildirişlər. */
export function badgeCount(badge: NavItem['badge'], counts: CountsDto | undefined): number {
  if (!counts || !badge) return 0
  return badge === 'messages' ? counts.pendingRequests + counts.unreadMessages : counts.unreadNotifications
}

/** Ana bölmənin tabları (Letterboxd-un "Films | Reviews | Lists" kimi). Alt menyudakı "Lent" ikonu bu üç səhifənin hamısında seçili qalır. */
export const HOME_SECTION = [
  { to: '/', labelKey: 'nav.home' },
  { to: '/reviews', labelKey: 'nav.reviews' },
  { to: '/lists', labelKey: 'nav.lists' },
] as const

export const isHomeSection = (pathname: string) => HOME_SECTION.some(s => s.to === (pathname.replace(/\/+$/, '') || '/'))

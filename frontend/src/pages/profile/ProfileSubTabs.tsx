import { NavLink } from 'react-router'
import { cn } from '@/lib/utils'

/** Profil tabının içində kiçik alt-seçim (məs. Filmlər | Bəyəndikləri). Hər biri ayrı URL-dir. */
export function ProfileSubTabs({ items, label }: { items: { to: string; label: string }[]; label: string }) {
  return (
    <nav aria-label={label} className="flex gap-1 text-sm">
      {items.map(i => (
        <NavLink key={i.to} to={i.to} end className={({ isActive }) => cn(
          'rounded-full px-3 py-1.5 text-muted-foreground transition-colors hover:text-foreground',
          isActive && 'bg-card font-medium text-foreground')}>
          {i.label}
        </NavLink>
      ))}
    </nav>
  )
}

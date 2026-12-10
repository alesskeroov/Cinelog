import { useEffect, useSyncExternalStore } from 'react'

// Səhifənin yuxarısında tam enli arxa plan şəkli (film kadrı, profil banneri) olanda
// kompüter başlığı onun üstündə şəffaf durur — Letterboxd kimi.
let active = 0
const listeners = new Set<() => void>()
const emit = () => listeners.forEach(l => l())

/** Səhifə arxa plan şəkli göstərirsə çağırır: başlıq şəffaf olur və şəkil onun altından başlayır. */
export function useHeroNav(on: boolean) {
  useEffect(() => {
    if (!on) return
    active++
    emit()
    return () => { active--; emit() }
  }, [on])
}

export function useIsHeroNav() {
  return useSyncExternalStore(
    l => { listeners.add(l); return () => listeners.delete(l) },
    () => active > 0,
  )
}

/** Başlıq arxa plan şəklinin üstündə şəffaf olanda: bərk fon əvəzinə yarımşəffaf, bulanıq "şüşə". */
export const GLASS = 'dark border-white/10 bg-black/55 text-foreground backdrop-blur-md'

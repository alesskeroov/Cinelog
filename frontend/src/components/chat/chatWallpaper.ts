import { useState } from 'react'

/** Söhbət fonu: seçilmiş filmin kadrı (backdropPath). Yalnız bu brauzerdə, hər söhbət üçün ayrıca saxlanılır. */
export type Wallpaper = { titleId: string; path: string }

const key = (userName: string, conversationId: string) => `cinelog.chatWallpaper.${userName.toLowerCase()}.${conversationId}`

function read(storageKey: string): Wallpaper | null {
  try {
    const raw = localStorage.getItem(storageKey)
    const value = raw ? JSON.parse(raw) as Partial<Wallpaper> : null
    return value?.titleId && value.path ? { titleId: value.titleId, path: value.path } : null
  } catch {
    return null
  }
}

export function useChatWallpaper(userName: string | undefined, conversationId: string) {
  const storageKey = userName ? key(userName, conversationId) : null
  const [state, setState] = useState(() => ({ key: storageKey, value: storageKey ? read(storageKey) : null }))
  // İstifadəçi dəyişərsə (çıxış/giriş) yenidən oxu
  const value = state.key === storageKey ? state.value : storageKey ? read(storageKey) : null

  const set = (next: Wallpaper | null) => {
    if (!storageKey) return
    try {
      if (next) localStorage.setItem(storageKey, JSON.stringify(next))
      else localStorage.removeItem(storageKey)
    } catch { /* yaddaş dolu və ya bağlıdır — yalnız bu sessiyada qalır */ }
    setState({ key: storageKey, value: next })
  }

  return [value, set] as const
}

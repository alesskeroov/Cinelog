import { useCallback, useSyncExternalStore } from 'react'
import { applyTheme, getInitialTheme, type Theme } from '@/lib/theme'

/** Tema dəyişəndə bütün useTheme istifadəçiləri (başlıq, menyu, ayarlar) birlikdə yenilənsin. */
const EVENT = 'cinelog-theme-change'

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange)
  window.addEventListener('storage', onChange)
  return () => {
    window.removeEventListener(EVENT, onChange)
    window.removeEventListener('storage', onChange)
  }
}

export function useTheme(): [Theme, (theme: Theme) => void] {
  const theme = useSyncExternalStore(subscribe, getInitialTheme)
  const setTheme = useCallback((next: Theme) => {
    applyTheme(next)
    window.dispatchEvent(new Event(EVENT))
  }, [])
  return [theme, setTheme]
}

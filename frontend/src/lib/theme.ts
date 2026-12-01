export type Theme = 'dark' | 'light'

const STORAGE_KEY = 'cinelog-theme'

/** Saxlanmış seçim; yoxdursa və ya səhvdirsə — qaranlıq (H üslubu). */
export function getInitialTheme(): Theme {
  return localStorage.getItem(STORAGE_KEY) === 'light' ? 'light' : 'dark'
}

export function applyTheme(theme: Theme): void {
  document.documentElement.classList.toggle('dark', theme === 'dark')
  localStorage.setItem(STORAGE_KEY, theme)
}

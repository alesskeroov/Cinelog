export type Theme = 'dark' | 'light'

const STORAGE_KEY = 'cinelog-theme'

/** Saxlanmış seçim; yoxdursa və ya səhvdirsə — qaranlıq (H üslubu). */
export function getInitialTheme(): Theme {
  return localStorage.getItem(STORAGE_KEY) === 'light' ? 'light' : 'dark'
}

export function applyTheme(theme: Theme): void {
  document.documentElement.classList.toggle('dark', theme === 'dark')
  // Telefonda status paneli / quraşdırılmış tətbiqin başlığı temanın fonu ilə eyni rəngdə olsun
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#14181c' : '#ffffff')
  localStorage.setItem(STORAGE_KEY, theme)
}

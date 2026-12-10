import { useSyncExternalStore } from 'react'

/**
 * Brauzerin "Tətbiqi quraşdır" təklifi (Android Chrome, kompüterdə Chrome/Edge).
 * Hadisə səhifə yüklənən kimi gəlir — komponent hələ yoxdur, ona görə burada (main.tsx-də import) tutulur.
 * iPhone Safari bu hadisəni vermir: orada istifadəçi "Paylaş → Ana ekrana əlavə et" edir.
 */
interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

let deferred: BeforeInstallPromptEvent | null = null
const listeners = new Set<() => void>()
const emit = () => listeners.forEach(l => l())

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', e => {
    e.preventDefault()          // brauzerin öz kiçik banneri yox — öz düyməmiz
    deferred = e as BeforeInstallPromptEvent
    emit()
  })
  window.addEventListener('appinstalled', () => { deferred = null; emit() })
}

function subscribe(l: () => void) {
  listeners.add(l)
  return () => { listeners.delete(l) }
}

/** Quraşdırma təklifi varsa — onu açan funksiya; yoxdursa null. */
export function useInstallPrompt(): (() => Promise<void>) | null {
  const available = useSyncExternalStore(subscribe, () => deferred !== null, () => false)
  if (!available) return null
  return async () => {
    const e = deferred
    if (!e) return
    await e.prompt()
    await e.userChoice
    deferred = null     // təklif bir dəfə istifadə olunur
    emit()
  }
}

/** Sayt artıq ana ekrandan (tətbiq kimi) açılıb? */
export function isStandalone(): boolean {
  if (typeof window === 'undefined') return false
  return window.matchMedia?.('(display-mode: standalone)').matches
    || (navigator as Navigator & { standalone?: boolean }).standalone === true
}

/** Hansı təlimatı əvvəl göstərək: iPhone/iPad, yoxsa Android (kompüterdə — Android). */
export function guessPlatform(): 'ios' | 'android' {
  if (typeof navigator === 'undefined') return 'android'
  const ua = navigator.userAgent
  const iPadOs = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1
  return /iPhone|iPad|iPod/i.test(ua) || iPadOs ? 'ios' : 'android'
}

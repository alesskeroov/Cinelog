import { useSyncExternalStore } from 'react'

/**
 * Qısa ömürlü real vaxt vəziyyəti: kim yazır, kim onlayndır.
 * Server cache-ində (TanStack Query) saxlanmır, çünki bunlar sorğu cavabı deyil, hadisə axınıdır.
 */
export const TYPING_TIMEOUT_MS = 5000

const typing = new Map<string, ReturnType<typeof setTimeout>>()
const online = new Map<string, boolean>()
const listeners = new Set<() => void>()
let version = 0

function emit() {
  version++
  listeners.forEach(l => l())
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

const snapshot = () => version

/** Qarşı tərəf bu söhbətdə yazır: 5 saniyə ərzində yeni hadisə gəlməsə, göstərici söner. */
export function setTyping(conversationId: string): void {
  clearTimeout(typing.get(conversationId))
  typing.set(conversationId, setTimeout(() => clearTyping(conversationId), TYPING_TIMEOUT_MS))
  emit()
}

/** Mesaj gəldi və ya vaxt bitdi. */
export function clearTyping(conversationId: string): void {
  if (!typing.has(conversationId)) return
  clearTimeout(typing.get(conversationId))
  typing.delete(conversationId)
  emit()
}

export function setOnline(userName: string, isOnline: boolean): void {
  online.set(userName, isOnline)
  emit()
}

/** Bağlantı bərpa olunanda: hadisələri buraxmış ola bilərik, serverin dediyinə qayıdırıq. */
export function resetChatEvents(): void {
  typing.forEach(clearTimeout)
  typing.clear()
  online.clear()
  emit()
}

export function useIsTyping(conversationId: string): boolean {
  useSyncExternalStore(subscribe, snapshot)
  return typing.has(conversationId)
}

/** Hadisə gəlibsə onu, gəlməyibsə serverin cavabını (initial) qaytarır. */
export function useIsOnline(userName: string, initial: boolean): boolean {
  useSyncExternalStore(subscribe, snapshot)
  return online.get(userName) ?? initial
}

export const THROTTLE_MS = 3000

/** "Yazıram" xəbərini ən çox 3 saniyədə bir göndərən funksiya qaytarır (hər söhbət üçün ayrıca). */
export function createTypingThrottle(send: (conversationId: string) => void, now: () => number = Date.now) {
  const last = new Map<string, number>()
  return (conversationId: string) => {
    const t = now()
    if (t - (last.get(conversationId) ?? -Infinity) < THROTTLE_MS) return
    last.set(conversationId, t)
    send(conversationId)
  }
}

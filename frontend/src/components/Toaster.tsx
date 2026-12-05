import { CircleCheck } from 'lucide-react'
import { useSyncExternalStore } from 'react'

/**
 * Qısa bildiriş ("Yadda saxlanıldı" kimi): ekranın sol yuxarısında (menyunun altında) çıxır, ~2 saniyə görünüb özü gedir.
 * Hər yerdən `toast('...')` çağırmaq olar; <Toaster /> AppRoutes-da bir dəfə qoyulub.
 */
type Toast = { id: number; message: string; leaving: boolean }

const VISIBLE_MS = 2200
const LEAVE_MS = 250

let toasts: Toast[] = []
let nextId = 1
const listeners = new Set<() => void>()
const emit = () => listeners.forEach(fn => fn())
const set = (next: Toast[]) => { toasts = next; emit() }

export function toast(message: string) {
  const id = nextId++
  // Eyni anda yalnız bir bildiriş — yenisi köhnəni əvəz edir
  set([{ id, message, leaving: false }])
  setTimeout(() => set(toasts.map(t => t.id === id ? { ...t, leaving: true } : t)), VISIBLE_MS)
  setTimeout(() => set(toasts.filter(t => t.id !== id)), VISIBLE_MS + LEAVE_MS)
}

const subscribe = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn) } }
const snapshot = () => toasts

export function Toaster() {
  const items = useSyncExternalStore(subscribe, snapshot, snapshot)
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 top-24 z-[100] flex flex-col items-center gap-2 px-4 sm:right-auto sm:left-6 sm:items-start sm:px-0">
      {items.map(t => (
        <div key={t.id} role="status"
          className={`flex items-center gap-2 rounded-full bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white shadow-lg shadow-black/30 ${
            t.leaving ? 'animate-out fade-out slide-out-to-top-2 fill-mode-forwards duration-200' : 'animate-in fade-in slide-in-from-top-3 duration-300'}`}>
          <CircleCheck className="size-4.5 shrink-0" aria-hidden />
          {t.message}
        </div>
      ))}
    </div>
  )
}

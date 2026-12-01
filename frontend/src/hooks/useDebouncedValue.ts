import { useEffect, useState } from 'react'

/** Dəyər `ms` müddət dəyişməyəndə yenilənir (hər hərfdə sorğu getməsin deyə). */
export function useDebouncedValue<T>(value: T, ms: number): T {
  const [debounced, setDebounced] = useState(value)
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), ms)
    return () => clearTimeout(timer)
  }, [value, ms])
  return debounced
}

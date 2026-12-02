import { useCallback } from 'react'
import { useSearchParams } from 'react-router'

/**
 * Səhifə nömrəsi URL-də: ?page=3. Link paylaşanda və geri düyməsində eyni səhifə açılır.
 * 1-ci səhifə URL-də yazılmır. Səhv dəyər (əl ilə yazılmış) 1 sayılır.
 */
export function usePageParam() {
  const [params, setParams] = useSearchParams()
  const n = Number(params.get('page'))
  const page = Number.isInteger(n) && n > 0 ? n : 1

  const setPage = useCallback((next: number) => setParams(prev => {
    const out = new URLSearchParams(prev)
    if (next <= 1) out.delete('page')
    else out.set('page', String(next))
    return out
  }), [setParams])

  return [page, setPage] as const
}

import type { InfiniteData, UseInfiniteQueryResult } from '@tanstack/react-query'
import { useState } from 'react'

type PageShape<T> = { items: T[]; hasMore: boolean }

/**
 * Sonsuz sorğunu səhifələməyə çevirir: hər dəfə yalnız bir səhifə göstərilir (‹ 1 2 [3] ›).
 * Sorğunun keş forması dəyişmir (mutasiyalar, invalidasiya əvvəlki kimi işləyir) — yeni səhifəyə
 * keçəndə lazım olsa növbəti səhifə yüklənir, köhnələrə qayıdanda keşdən götürülür.
 * `resetKey` dəyişəndə (sıralama, istifadəçi...) 1-ci səhifəyə qayıdır.
 * `anchorId` verilsə səhifə dəyişəndə həmin elementə, yoxsa səhifənin başına sürüşür.
 */
export function usePager<T>(
  query: UseInfiniteQueryResult<InfiniteData<PageShape<T>>, unknown>,
  resetKey = '',
  anchorId?: string,
) {
  const [state, setState] = useState({ key: resetKey, page: 1 })
  const pages = query.data?.pages ?? []
  const requested = state.key === resetKey ? state.page : 1
  // İnvalidasiyadan sonra səhifə sayı azala bilər — mövcud olanla məhdudlaşdır
  const page = Math.max(1, Math.min(requested, pages.length + (query.hasNextPage ? 1 : 0)))
  const loading = page > pages.length && pages.length > 0
  // Növbəti səhifə yüklənənə qədər əvvəlkini göstər (boş ekran olmasın)
  const shown = pages[page - 1] ?? pages[pages.length - 1]

  const go = (n: number) => {
    if (n > pages.length && query.hasNextPage && !query.isFetchingNextPage) void query.fetchNextPage()
    setState({ key: resetKey, page: n })
    const anchor = anchorId ? document.getElementById(anchorId) : null
    if (anchor) anchor.scrollIntoView({ block: 'start' })
    else window.scrollTo({ top: 0 })
  }

  return {
    page,
    items: shown?.items ?? [],
    hasMore: page < pages.length || !!query.hasNextPage,
    loading: loading || query.isFetchingNextPage,
    go,
  }
}

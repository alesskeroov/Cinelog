import { useQuery } from '@tanstack/react-query'
import { apiFetch, type ApiError } from './client'
import type { TonightDto } from './types'

export type TonightType = 'all' | 'movie' | 'tv' | 'anime'
/** IMDb: 10 üzərindən; Cinelog: istifadəçilərin ortalaması, 5 ulduz üzərindən. */
export type TonightRating = { source: 'imdb' | 'cinelog'; min: number }
export type TonightFilters = { type: TonightType; genre: number | null; decade: number | null; rating?: TonightRating | null }

export function tonightQuery(f: TonightFilters): string {
  const params = new URLSearchParams({ type: f.type })
  if (f.genre != null) params.set('genre', String(f.genre))
  if (f.decade != null) params.set('decade', String(f.decade))
  if (f.rating) {
    params.set('ratingSource', f.rating.source)
    params.set('minRating', String(f.rating.min))
  }
  return params.toString()
}

/** Çarxın namizədləri. Hər açılışda təzə: watchlist və təsadüfi seçim dəyişə bilər. */
export function useTonight(f: TonightFilters) {
  return useQuery<TonightDto, ApiError>({
    queryKey: ['tonight', f],
    queryFn: ({ signal }) => apiFetch(`/api/me/tonight?${tonightQuery(f)}`, { signal }),
    staleTime: 0,
    // Server hər sorğuda qarışdırır: fırlanma zamanı yenidən yüklənsə, göstərici başqa filmdə dayanardı
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
}

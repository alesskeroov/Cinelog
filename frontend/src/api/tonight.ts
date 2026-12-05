import { useQuery } from '@tanstack/react-query'
import { apiFetch, type ApiError } from './client'
import type { TonightDto } from './types'

export type TonightType = 'all' | 'movie' | 'tv' | 'anime'
/** IMDb: 10 üzərindən; Cinelog: istifadəçilərin ortalaması, 5 ulduz üzərindən. */
export type TonightRating = { source: 'imdb' | 'cinelog'; min: number }
export type TonightFilters = { type: TonightType; genre: number | null; decade: number | null; rating?: TonightRating | null }

/** "Yeni çarx"da serverə göndərilən açar: TMDB-dəki film "Movie:603", TMDB-siz başlıq öz Id-si ilə. */
export const exclusionKey = (c: { titleId?: string | null; tmdbId?: number | null; mediaType: string }) =>
  c.tmdbId != null ? `${c.mediaType}:${c.tmdbId}` : (c.titleId ?? '')

/** Server bundan çoxunu qəbul etmir (URL çox uzanmasın) — ən köhnələri atılır. */
export const MAX_EXCLUDE = 200

export function tonightQuery(f: TonightFilters, exclude: string[] = []): string {
  const params = new URLSearchParams({ type: f.type })
  if (f.genre != null) params.set('genre', String(f.genre))
  if (f.decade != null) params.set('decade', String(f.decade))
  if (f.rating) {
    params.set('ratingSource', f.rating.source)
    params.set('minRating', String(f.rating.min))
  }
  for (const key of exclude.slice(-MAX_EXCLUDE)) params.append('exclude', key)
  return params.toString()
}

/**
 * Çarxın namizədləri. Hər açılışda təzə: watchlist və təsadüfi seçim dəyişə bilər.
 * `exclude`: "Yeni çarx" — əvvəlki çarxlarda göstərilmiş filmlər bir daha gəlməsin.
 */
export function useTonight(f: TonightFilters, exclude: string[] = []) {
  return useQuery<TonightDto, ApiError>({
    queryKey: ['tonight', f, exclude],
    queryFn: ({ signal }) => apiFetch(`/api/me/tonight?${tonightQuery(f, exclude)}`, { signal }),
    staleTime: 0,
    // Server hər sorğuda qarışdırır: fırlanma zamanı yenidən yüklənsə, göstərici başqa filmdə dayanardı
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
}

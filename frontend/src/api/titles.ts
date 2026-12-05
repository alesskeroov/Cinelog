import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { toRouteMediaType, type ApiMediaType } from '@/lib/mediaType'
import { apiFetch, type ApiError } from './client'
import type { TitleDetailsDto, TitleDto, TitleStatsDto, TitleSummaryDto, TitleSummaryPage } from './types'

export const MIN_SEARCH_LENGTH = 2

export function useTitleSearch(query: string) {
  const q = query.trim()
  return useQuery<TitleSummaryDto[], ApiError>({
    // Açar sorğunun özüdür: köhnə sorğunun gec gələn cavabı yeni sorğunun nəticəsini əvəz edə bilməz
    queryKey: ['titles', 'search', q.toLowerCase()],
    queryFn: ({ signal }) => apiFetch(`/api/titles/search?q=${encodeURIComponent(q)}`, { signal, auth: false }),
    enabled: q.length >= MIN_SEARCH_LENGTH,
    staleTime: 10 * 60_000,   // backend də 10 dəqiqə saxlayır
  })
}

export function useTitle(id: string) {
  return useQuery<TitleDto, ApiError>({
    queryKey: ['titles', id],
    queryFn: ({ signal }) => apiFetch(`/api/titles/${encodeURIComponent(id)}`, { signal }),
  })
}

/** Janr, rejissor, aktyorlar, IMDb reytinqi. Backend 24 saat saxlayır, burada da uzun müddət təzə sayılır. */
export function useTitleDetails(id: string) {
  return useQuery<TitleDetailsDto, ApiError>({
    queryKey: ['titles', id, 'details'],
    queryFn: ({ signal }) => apiFetch(`/api/titles/${encodeURIComponent(id)}/details`, { signal, auth: false }),
    staleTime: 60 * 60_000,
    retry: 1,
  })
}

/** Cinelog statistikası. Qeyd dəyişəndə useInvalidateMyLogs onu yeniləyir. */
export function useTitleStats(id: string) {
  return useQuery<TitleStatsDto, ApiError>({
    queryKey: ['titles', id, 'stats'],
    queryFn: ({ signal }) => apiFetch(`/api/titles/${encodeURIComponent(id)}/stats`, { signal, auth: false }),
  })
}

export type DiscoverSort = 'popular' | 'rating' | 'newest'

/** Kateqoriya üzrə gəzinti süzgəcləri. year və decade eyni anda olmur. */
export type DiscoverFilters = {
  type: 'movie' | 'tv'
  genre?: number
  year?: number
  decade?: number
  minRating?: number
  sort: DiscoverSort
}

export function discoverUrl(f: DiscoverFilters, page: number) {
  const params = new URLSearchParams({ type: f.type, sort: f.sort, page: String(page) })
  if (f.genre) params.set('genre', String(f.genre))
  if (f.year) params.set('year', String(f.year))
  if (f.decade) params.set('decade', String(f.decade))
  if (f.minRating) params.set('minRating', String(f.minRating))
  return `/api/titles/discover?${params}`
}

/** Bir səhifə discover nəticəsi. Səhifə dəyişəndə köhnə səhifə yenisi gələnə qədər ekranda qalır. */
export function useDiscover(filters: DiscoverFilters, page: number, enabled = true) {
  return useQuery<TitleSummaryPage, ApiError>({
    queryKey: ['titles', 'discover', filters, page],
    queryFn: ({ signal }) => apiFetch(discoverUrl(filters, page), { signal, auth: false }),
    placeholderData: keepPreviousData,
    staleTime: 30 * 60_000,
    enabled,
  })
}

/** Kinoteatrlarda olan ən yeni filmlər (Lent). */
export function useNowPlaying() {
  return useQuery<TitleSummaryDto[], ApiError>({
    queryKey: ['titles', 'now-playing'],
    queryFn: ({ signal }) => apiFetch('/api/titles/now-playing', { signal, auth: false }),
    staleTime: 60 * 60_000,
  })
}

export function usePopularTitles() {
  return useQuery<TitleSummaryDto[], ApiError>({
    queryKey: ['titles', 'popular'],
    queryFn: ({ signal }) => apiFetch('/api/titles/popular', { signal, auth: false }),
    staleTime: 60 * 60_000,
  })
}

/** Onboarding başlıqları: Cinelog-da çox qiymətləndirilənlər + sabit lövbərlər (ortaq reytinq yaransın deyə). */
export function useOnboardingTitles() {
  return useQuery<TitleSummaryDto[], ApiError>({
    queryKey: ['titles', 'onboarding'],
    queryFn: ({ signal }) => apiFetch('/api/titles/onboarding', { signal, auth: false }),
    staleTime: 30 * 60_000,
  })
}

/** TMDB başlığını bazaya gətirir (artıq varsa, mövcud olanı qaytarır). */
export function importTitle(mediaType: ApiMediaType, tmdbId: number): Promise<TitleDto> {
  return apiFetch(`/api/titles/tmdb/${toRouteMediaType(mediaType)}/${tmdbId}`)
}

export function useImportTitle() {
  return useMutation<TitleDto, ApiError, { mediaType: ApiMediaType; tmdbId: number }>({
    mutationFn: ({ mediaType, tmdbId }) => importTitle(mediaType, tmdbId),
  })
}

/** TMDB siyahısındakı başlığı açır: bazaya gətirir və film səhifəsinə keçir. */
export function useOpenTmdbTitle() {
  const navigate = useNavigate()
  const importer = useImportTitle()
  const open = (item: TitleSummaryDto) =>
    importer.mutate({ mediaType: item.mediaType, tmdbId: item.tmdbId }, {
      onSuccess: title => navigate(`/titles/${title.id}`),
    })
  return { open, importer, busyId: importer.isPending ? importer.variables?.tmdbId : undefined }
}

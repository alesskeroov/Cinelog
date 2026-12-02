import { useMutation, useQuery } from '@tanstack/react-query'
import { toRouteMediaType, type ApiMediaType } from '@/lib/mediaType'
import { apiFetch, type ApiError } from './client'
import type { TitleDetailsDto, TitleDto, TitleStatsDto, TitleSummaryDto } from './types'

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

export function usePopularTitles() {
  return useQuery<TitleSummaryDto[], ApiError>({
    queryKey: ['titles', 'popular'],
    queryFn: ({ signal }) => apiFetch('/api/titles/popular', { signal, auth: false }),
    staleTime: 60 * 60_000,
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

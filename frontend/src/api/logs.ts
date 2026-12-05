import { useMemo } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/auth/useAuth'
import { apiFetch, type ApiError } from './client'
import type { CreateLogRequest, LogDto, MyLogDto, UpdateLogRequest } from './types'

const MY_LOGS = ['logs', 'me'] as const

export function useMyLogs(titleId?: string, enabled = true) {
  return useQuery<MyLogDto[], ApiError>({
    queryKey: [...MY_LOGS, titleId ?? 'all'],
    queryFn: ({ signal }) =>
      apiFetch(`/api/logs/me${titleId ? `?titleId=${encodeURIComponent(titleId)}` : ''}`, { signal }),
    enabled,
  })
}

type TitleKey = { id?: string | null; tmdbId?: number | null; mediaType?: string | null }

/**
 * Mənim baxdıqlarım: plakatın çərçivəsini rəngləmək üçün yoxlayıcı.
 * Bütün qeydlərim bir dəfə yüklənir (eyni sorğu, qeyd dəyişəndə özü yenilənir); qonaqda heç nə "baxılmış" deyil.
 */
export function useWatched(): (title: TitleKey) => boolean {
  const { status } = useAuth()
  const logs = useMyLogs(undefined, status === 'authenticated')
  return useMemo(() => {
    const ids = new Set<string>()
    const tmdb = new Set<string>()
    for (const l of logs.data ?? []) {
      ids.add(l.titleId)
      if (l.tmdbId != null) tmdb.add(`${l.mediaType}:${l.tmdbId}`)
    }
    return (t: TitleKey) => (t.id != null && ids.has(t.id))
      || (t.tmdbId != null && t.mediaType != null && tmdb.has(`${t.mediaType}:${t.tmdbId}`))
  }, [logs.data])
}

export const createLog = (body: CreateLogRequest) => apiFetch<LogDto>('/api/logs', { method: 'POST', json: body })
/** PUT qeydi TAM əvəz edir: bütün sahələr göndərilməlidir. */
export const updateLog = (id: string, body: UpdateLogRequest) =>
  apiFetch<LogDto>(`/api/logs/${id}`, { method: 'PUT', json: body })
export const deleteLog = (id: string) => apiFetch<void>(`/api/logs/${id}`, { method: 'DELETE' })

/** Qeyd dəyişdi: ondan asılı hər şey (qeydlərim, rəylər, statistika, uyğunluqlar, profillər) yenilənir. */
function useInvalidateMyLogs() {
  const client = useQueryClient()
  return () => Promise.all([
    client.invalidateQueries({ queryKey: MY_LOGS }),
    client.invalidateQueries({ queryKey: ['matches'] }),
    client.invalidateQueries({ queryKey: ['profile'] }),
    client.invalidateQueries({ queryKey: ['watchlist'] }),   // qeyd olunan film backend-də watchlist-dən çıxır
    client.invalidateQueries({ predicate: q => q.queryKey[0] === 'titles' && (q.queryKey[2] === 'reviews' || q.queryKey[2] === 'stats') }),
  ])
}

export function useCreateLog() {
  const invalidate = useInvalidateMyLogs()
  return useMutation<LogDto, ApiError, CreateLogRequest>({ mutationFn: createLog, onSuccess: invalidate })
}

export function useUpdateLog() {
  const invalidate = useInvalidateMyLogs()
  return useMutation<LogDto, ApiError, { id: string; body: UpdateLogRequest }>({
    mutationFn: ({ id, body }) => updateLog(id, body),
    onSuccess: invalidate,
  })
}

export function useDeleteLog() {
  const invalidate = useInvalidateMyLogs()
  return useMutation<void, ApiError, string>({ mutationFn: deleteLog, onSuccess: invalidate })
}

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { apiFetch, type ApiError } from './client'

export type ReportReason = 'Spam' | 'Harassment' | 'FakeProfile' | 'Other'

export function useBlock(userName: string) {
  const client = useQueryClient()
  return useMutation<void, ApiError, void>({
    mutationFn: () => apiFetch(`/api/users/${encodeURIComponent(userName)}/block`, { method: 'POST' }),
    // Blokdan sonra hər şey (profillər, uyğunluqlar, söhbətlər, rəylər) yenidən soruşulsun
    onSuccess: () => client.invalidateQueries(),
  })
}

export function useReport() {
  return useMutation<void, ApiError, { userName: string; conversationId: string | null; reason: ReportReason; note: string | null }>({
    mutationFn: body => apiFetch('/api/reports', { method: 'POST', json: body }),
  })
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/auth/useAuth'
import { apiFetch, type ApiError } from './client'
import type { ConversationDto, CountsDto, MessageDto } from './types'

export type Box = 'inbox' | 'requests'
export const messagesKey = (id: string) => ['conversations', id, 'messages'] as const

export function useConversations(box: Box) {
  return useQuery<ConversationDto[], ApiError>({
    queryKey: ['conversations', 'list', box],
    queryFn: ({ signal }) => apiFetch(`/api/conversations?box=${box}`, { signal }),
  })
}

export function useConversation(id: string) {
  return useQuery<ConversationDto, ApiError>({
    queryKey: ['conversations', id],
    queryFn: ({ signal }) => apiFetch(`/api/conversations/${id}`, { signal }),
  })
}

export function useMessages(id: string) {
  return useQuery<MessageDto[], ApiError>({
    queryKey: messagesKey(id),
    queryFn: ({ signal }) => apiFetch(`/api/conversations/${id}/messages`, { signal }),
  })
}

/** Menyu sayğacı. Real vaxt "countsChanged" hadisəsi bu sorğunu yeniləyir. */
export function useCounts() {
  const { status } = useAuth()
  return useQuery<CountsDto, ApiError>({
    queryKey: ['counts'],
    queryFn: ({ signal }) => apiFetch('/api/me/counts', { signal }),
    enabled: status === 'authenticated',
    staleTime: 30_000,
  })
}

/**
 * Siyahılar, söhbət başlığı (sorğu limiti) və sayğac yenilənir.
 * Mesajların özü yenidən yüklənmir: yeni mesaj cache-ə birbaşa əlavə olunur (titrəmə olmur).
 */
function useRefreshChat() {
  const client = useQueryClient()
  return () => Promise.all([
    client.invalidateQueries({ queryKey: ['conversations', 'list'] }),
    client.invalidateQueries({ predicate: q => q.queryKey[0] === 'conversations' && q.queryKey.length === 2 }),
    client.invalidateQueries({ queryKey: ['counts'] }),
  ])
}

export function useSendMessage(id: string) {
  const client = useQueryClient()
  const refresh = useRefreshChat()
  return useMutation<MessageDto, ApiError, string>({
    mutationFn: body => apiFetch(`/api/conversations/${id}/messages`, { method: 'POST', json: { body } }),
    onSuccess: message => {
      client.setQueryData<MessageDto[]>(messagesKey(id), old =>
        old?.some(m => m.id === message.id) ? old : [...(old ?? []), message])
      void refresh()
    },
  })
}

export function useStartConversation() {
  const refresh = useRefreshChat()
  return useMutation<ConversationDto, ApiError, { userName: string; body: string }>({
    mutationFn: body => apiFetch('/api/conversations', { method: 'POST', json: body }),
    onSuccess: () => void refresh(),
  })
}

export function useMarkRead(id: string) {
  const client = useQueryClient()
  return useMutation<void, ApiError, void>({
    mutationFn: () => apiFetch(`/api/conversations/${id}/read`, { method: 'POST' }),
    onSuccess: () => Promise.all([
      client.invalidateQueries({ queryKey: ['counts'] }),
      client.invalidateQueries({ queryKey: ['conversations', 'list'] }),
    ]),
  })
}

export function useDeclineRequest() {
  const refresh = useRefreshChat()
  return useMutation<void, ApiError, string>({
    mutationFn: id => apiFetch(`/api/conversations/${id}`, { method: 'DELETE' }),
    onSuccess: () => void refresh(),
  })
}

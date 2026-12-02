import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useAuth } from '@/auth/useAuth'
import { apiFetch, type ApiError } from './client'
import {
  appendMessage, asDeleted, mapMessages, messagesKey, PAGE_SIZE, updateConversationMessages,
  type MessageCursor, type MessagePages,
} from './messageCache'
import type { ConversationDto, ConversationMatchDto, CountsDto, MessageDto } from './types'

export type Box = 'inbox' | 'requests'
export { messagesKey }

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

/**
 * Mesajlar səhifə-səhifə: ilk səhifə ən son 50 mesajdır, fetchPreviousPage daha köhnələri gətirir.
 * Səhifələr köhnədən yeniyə düzülür — `data.pages.flat()` ekrandakı sıradır.
 */
export function useMessages(id: string) {
  return useInfiniteQuery<MessageDto[], ApiError, MessagePages, ReturnType<typeof messagesKey>, MessageCursor>({
    queryKey: messagesKey(id),
    initialPageParam: null,
    queryFn: ({ pageParam, signal }) => {
      const query = pageParam
        ? `?before=${encodeURIComponent(pageParam.before)}&beforeId=${pageParam.beforeId}` : ''
      return apiFetch(`/api/conversations/${id}/messages${query}`, { signal })
    },
    // Tam səhifə gəlibsə, daha köhnələri ola bilər: kursor ən köhnə mesajdır
    getPreviousPageParam: first => first.length < PAGE_SIZE ? undefined : { before: first[0].sentAt, beforeId: first[0].id },
    getNextPageParam: () => undefined,
  })
}

/** Başlıq: uyğunluq faizi və ortaq filmlər. */
export function useConversationMatch(id: string) {
  return useQuery<ConversationMatchDto, ApiError>({
    queryKey: ['conversations', id, 'match'],
    queryFn: ({ signal }) => apiFetch(`/api/conversations/${id}/match`, { signal }),
    staleTime: 5 * 60_000,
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

export type SendInput = { body?: string; titleId?: string }

export function useSendMessage(id: string) {
  const client = useQueryClient()
  const refresh = useRefreshChat()
  return useMutation<MessageDto, ApiError, SendInput>({
    mutationFn: input => apiFetch(`/api/conversations/${id}/messages`, { method: 'POST', json: input }),
    onSuccess: message => {
      updateConversationMessages(client, id, data => appendMessage(data, message))
      void refresh()
    },
  })
}

/** Öz mesajını redaktə et (15 dəqiqə ərzində). */
export function useEditMessage(id: string) {
  const client = useQueryClient()
  return useMutation<MessageDto, ApiError, { messageId: string; body: string }>({
    mutationFn: ({ messageId, body }) =>
      apiFetch(`/api/conversations/${id}/messages/${messageId}`, { method: 'PATCH', json: { body } }),
    onSuccess: message => {
      updateConversationMessages(client, id, data => mapMessages(data, m => m.id === message.id ? message : m))
      void client.invalidateQueries({ queryKey: ['conversations', 'list'] })
    },
  })
}

/** Öz mesajını hamı üçün sil. */
export function useDeleteMessage(id: string) {
  const client = useQueryClient()
  return useMutation<void, ApiError, string>({
    mutationFn: messageId => apiFetch(`/api/conversations/${id}/messages/${messageId}`, { method: 'DELETE' }),
    onSuccess: (_, messageId) => {
      updateConversationMessages(client, id, data => mapMessages(data, m => m.id === messageId ? asDeleted(m) : m))
      void client.invalidateQueries({ queryKey: ['conversations', 'list'] })
    },
  })
}

export function useStartConversation() {
  const refresh = useRefreshChat()
  return useMutation<ConversationDto, ApiError, { userName: string; body?: string; titleId?: string }>({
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

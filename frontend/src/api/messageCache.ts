import type { InfiniteData, QueryClient } from '@tanstack/react-query'
import type { MessageDto } from './types'

/** Köhnə mesajları yükləmək üçün kursor: ən köhnə yüklənmiş mesaj. null — ən son səhifə. */
export type MessageCursor = { before: string; beforeId: string } | null
export type MessagePages = InfiniteData<MessageDto[], MessageCursor>

export const PAGE_SIZE = 50
export const messagesKey = (id: string) => ['conversations', id, 'messages'] as const

/** Səhifələr köhnədən yeniyə düzülüb; yeni mesaj son səhifənin sonuna gedir (təkrar olmur). */
export function appendMessage(data: MessagePages | undefined, message: MessageDto): MessagePages | undefined {
  if (!data || data.pages.some(p => p.some(m => m.id === message.id))) return data
  const pages = data.pages.length ? data.pages : [[]]
  return { ...data, pages: [...pages.slice(0, -1), [...pages[pages.length - 1], message]] }
}

export function mapMessages(data: MessagePages | undefined, fn: (m: MessageDto) => MessageDto): MessagePages | undefined {
  if (!data) return data
  return { ...data, pages: data.pages.map(p => p.map(fn)) }
}

/** Açıq söhbətin (cache-də varsa) mesajlarını dəyişir; açılmamış söhbət üçün cache yaratmır. */
export function updateConversationMessages(client: QueryClient, conversationId: string,
  fn: (data: MessagePages | undefined) => MessagePages | undefined): void {
  client.setQueryData<MessagePages>(messagesKey(conversationId), old => old === undefined ? old : fn(old))
}

const time = (iso: string) => Date.parse(iso)

/** Qarşı tərəf readAt anına qədər oxudu → həmin ana qədər göndərdiyim mesajlar "görüldü". */
export function markSeen(m: MessageDto, readAt: string): MessageDto {
  return m.isMine && m.status !== 'seen' && time(m.sentAt) <= time(readAt) ? { ...m, status: 'seen' } : m
}

/** Mesajlarım at anına qədər çatdı ("görüldü" geri düşmür). */
export function markDelivered(m: MessageDto, at: string): MessageDto {
  return m.isMine && m.status === 'sent' && time(m.sentAt) <= time(at) ? { ...m, status: 'delivered' } : m
}

/** "Hamı üçün sil" yerli görünüşü (server də eyni formanı qaytarır). */
export function asDeleted(m: MessageDto): MessageDto {
  return { ...m, isDeleted: true, body: '', title: null }
}

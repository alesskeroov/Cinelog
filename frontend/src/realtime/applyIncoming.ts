import type { QueryClient } from '@tanstack/react-query'
import { appendMessage, mapMessages, markDelivered, markSeen, updateConversationMessages } from '@/api/messageCache'
import type { MessageDto } from '@/api/types'
import { clearTyping } from './chatEvents'

const refreshLists = (client: QueryClient) => {
  void client.invalidateQueries({ queryKey: ['conversations', 'list'] })
  void client.invalidateQueries({ queryKey: ['counts'] })
}

/**
 * Real vaxt gələn mesaj: söhbət açıqdırsa (cache-də varsa) son səhifənin sonuna əlavə olunur;
 * siyahılar və sayğac yenidən soruşulur. Eyni hadisə iki dəfə gəlsə, mesaj təkrarlanmır.
 */
export function applyIncomingMessage(client: QueryClient, message: MessageDto): void {
  clearTyping(message.conversationId)   // mesaj gəldi → "yazır…" söner
  updateConversationMessages(client, message.conversationId, data => appendMessage(data, message))
  refreshLists(client)
}

/** Redaktə və ya silmə: mesaj yerində dəyişir; siyahıdakı önizləmə də yenilənir. */
export function applyMessageUpdated(client: QueryClient, message: MessageDto): void {
  updateConversationMessages(client, message.conversationId,
    data => mapMessages(data, m => m.id === message.id ? { ...message, isMine: m.isMine, status: m.status } : m))
  void client.invalidateQueries({ queryKey: ['conversations', 'list'] })
}

export function applyMessagesRead(client: QueryClient, conversationId: string, readAt: string): void {
  updateConversationMessages(client, conversationId, data => mapMessages(data, m => markSeen(m, readAt)))
}

export function applyMessagesDelivered(client: QueryClient, conversationId: string, at: string): void {
  updateConversationMessages(client, conversationId, data => mapMessages(data, m => markDelivered(m, at)))
}

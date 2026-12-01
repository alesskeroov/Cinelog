import type { QueryClient } from '@tanstack/react-query'
import { messagesKey } from '@/api/conversations'
import type { MessageDto } from '@/api/types'

/**
 * Real vaxt gələn mesaj: söhbət açıqdırsa (cache-də varsa) siyahının sonuna əlavə olunur;
 * siyahılar və sayğac yenidən soruşulur. Eyni hadisə iki dəfə gəlsə, mesaj təkrarlanmır.
 */
export function applyIncomingMessage(client: QueryClient, message: MessageDto): void {
  client.setQueryData<MessageDto[]>(messagesKey(message.conversationId), old =>
    old === undefined || old.some(m => m.id === message.id) ? old : [...old, message])
  void client.invalidateQueries({ queryKey: ['conversations', 'list'] })
  void client.invalidateQueries({ queryKey: ['counts'] })
}

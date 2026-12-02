import type { HubConnection } from '@microsoft/signalr'
import { createContext, useContext, useMemo } from 'react'
import { createTypingThrottle } from './chatEvents'

/** RealtimeProvider-in açdığı SignalR bağlantısı (qonaq və ya hələ qoşulmayıbsa null). */
export const ChatConnectionContext = createContext<HubConnection | null>(null)

export const useChatConnection = () => useContext(ChatConnectionContext)

/** "Yazıram" xəbəri: ən çox 3 saniyədə bir; bağlantı yoxdursa səssizcə heç nə etmir. */
export function useTypingNotifier(): (conversationId: string) => void {
  const connection = useChatConnection()
  return useMemo(() => createTypingThrottle(id => {
    if (connection?.state === 'Connected') void connection.invoke('Typing', id).catch(() => {})
  }), [connection])
}

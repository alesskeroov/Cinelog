import { HubConnectionBuilder, LogLevel, type HubConnection } from '@microsoft/signalr'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { getAccessToken } from '@/api/client'
import type { MessageDto } from '@/api/types'
import { useAuth } from '@/auth/useAuth'
import { applyIncomingMessage, applyMessageUpdated, applyMessagesDelivered, applyMessagesRead } from './applyIncoming'
import { ChatConnectionContext } from './chatConnection'
import { resetChatEvents, setOnline, setTyping } from './chatEvents'

/** Daxil olmuş istifadəçi üçün SignalR bağlantısı: mesajlar, ✓ işarələri, "yazır…", onlayn və sayğac dərhal yenilənir. */
export function RealtimeProvider({ children }: { children: ReactNode }) {
  const { status, user, logout } = useAuth()
  const client = useQueryClient()
  const [connection, setConnection] = useState<HubConnection | null>(null)
  // logout hər render-də yeni funksiya ola bilər: bağlantını yenidən qurmamaq üçün ref-də saxlanır
  const logoutRef = useRef(logout)
  useEffect(() => { logoutRef.current = logout }, [logout])

  useEffect(() => {
    if (status !== 'authenticated') return

    const hub = new HubConnectionBuilder()
      .withUrl('/hubs/chat', { accessTokenFactory: () => getAccessToken() ?? '' })
      .withAutomaticReconnect()
      .configureLogging(LogLevel.Warning)
      .build()

    hub.on('messageReceived', (message: MessageDto) => applyIncomingMessage(client, message))
    hub.on('messageUpdated', (message: MessageDto) => applyMessageUpdated(client, message))
    hub.on('messagesRead', (conversationId: string, readAt: string) => applyMessagesRead(client, conversationId, readAt))
    hub.on('messagesDelivered', (conversationId: string, at: string) => applyMessagesDelivered(client, conversationId, at))
    hub.on('typing', (conversationId: string) => setTyping(conversationId))
    hub.on('presenceChanged', (userName: string, online: boolean) => setOnline(userName, online))
    // Admin banladı: bütün açıq səhifələr çıxış edir (giriş səhifəsi səbəbi göstərir)
    // RealtimeProvider router-dən kənardadır: keçid tam səhifə yüklənməsi ilə
    hub.on('sessionEnded', () => { void logoutRef.current().finally(() => window.location.assign('/login')) })
    hub.on('countsChanged', () => {
      void client.invalidateQueries({ queryKey: ['counts'] })
      void client.invalidateQueries({ queryKey: ['notifications'] })   // bildiriş səhifəsi açıqdırsa, siyahı da yenilənsin
    })
    // Bağlantı kəsilib bərpa olundu: arada nəyisə buraxmış ola bilərik
    hub.onreconnected(() => {
      resetChatEvents()
      void client.invalidateQueries({ queryKey: ['conversations'] })
    })

    void hub.start()
      .then(() => setConnection(hub))   // "yazıram" yalnız qoşulduqdan sonra göndərilə bilər
      .catch(() => { /* server əlçatan deyil: səhifə adi sorğularla işləməyə davam edir */ })
    return () => {
      setConnection(null)
      resetChatEvents()
      void hub.stop()
    }
  }, [status, user?.id, client])

  return <ChatConnectionContext.Provider value={connection}>{children}</ChatConnectionContext.Provider>
}

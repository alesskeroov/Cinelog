import { HubConnectionBuilder, LogLevel } from '@microsoft/signalr'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect, type ReactNode } from 'react'
import { getAccessToken } from '@/api/client'
import type { MessageDto } from '@/api/types'
import { useAuth } from '@/auth/useAuth'
import { applyIncomingMessage } from './applyIncoming'

/** Daxil olmuş istifadəçi üçün SignalR bağlantısı: yeni mesajlar və sayğac dərhal yenilənir. */
export function RealtimeProvider({ children }: { children: ReactNode }) {
  const { status, user } = useAuth()
  const client = useQueryClient()

  useEffect(() => {
    if (status !== 'authenticated') return

    const connection = new HubConnectionBuilder()
      .withUrl('/hubs/chat', { accessTokenFactory: () => getAccessToken() ?? '' })
      .withAutomaticReconnect()
      .configureLogging(LogLevel.Warning)
      .build()

    connection.on('messageReceived', (message: MessageDto) => applyIncomingMessage(client, message))
    connection.on('countsChanged', () => {
      void client.invalidateQueries({ queryKey: ['counts'] })
      void client.invalidateQueries({ queryKey: ['notifications'] })   // bildiriş səhifəsi açıqdırsa, siyahı da yenilənsin
    })
    // Bağlantı kəsilib bərpa olundu: arada nəyisə buraxmış ola bilərik
    connection.onreconnected(() => void client.invalidateQueries({ queryKey: ['conversations'] }))

    void connection.start().catch(() => { /* server əlçatan deyil: səhifə adi sorğularla işləməyə davam edir */ })
    return () => void connection.stop()
  }, [status, user?.id, client])

  return children
}

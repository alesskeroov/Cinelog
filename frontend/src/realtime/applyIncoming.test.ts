import { QueryClient } from '@tanstack/react-query'
import { describe, expect, it } from 'vitest'
import { messagesKey, type MessagePages } from '@/api/messageCache'
import { message } from '@/test/fixtures/chat'
import { applyIncomingMessage, applyMessageUpdated, applyMessagesDelivered, applyMessagesRead } from './applyIncoming'

const pages = (...p: ReturnType<typeof message>[][]): MessagePages => ({ pages: p, pageParams: p.map(() => null) })
const ids = (client: QueryClient) => client.getQueryData<MessagePages>(messagesKey('c1'))!.pages.flat().map(m => m.id)
const byId = (client: QueryClient, id: string) =>
  client.getQueryData<MessagePages>(messagesKey('c1'))!.pages.flat().find(m => m.id === id)!

describe('applyIncoming', () => {
  it('dedupes by id in infinite cache', () => {
    const client = new QueryClient()
    client.setQueryData(messagesKey('c1'), pages([message('m0', 'Köhnə', false)], [message('m1', 'Salam', false)]))

    applyIncomingMessage(client, message('m2', 'Necəsən?', false))
    applyIncomingMessage(client, message('m2', 'Necəsən?', false))   // təkrar hadisə

    expect(ids(client)).toEqual(['m0', 'm1', 'm2'])
    expect(client.getQueryData<MessagePages>(messagesKey('c1'))!.pages[1].map(m => m.id)).toEqual(['m1', 'm2'])
  })

  it('does not create a cache entry for unopened conversations', () => {
    const client = new QueryClient()
    applyIncomingMessage(client, message('m1', 'Salam', false))
    expect(client.getQueryData(messagesKey('c1'))).toBeUndefined()
  })

  it('marks only my older messages seen', () => {
    const client = new QueryClient()
    client.setQueryData(messagesKey('c1'), pages([
      message('a', '1', true, { sentAt: '2026-12-02T10:00:00Z', status: 'delivered' }),
      message('b', '2', false, { sentAt: '2026-12-02T10:01:00Z' }),
      message('c', '3', true, { sentAt: '2026-12-02T10:05:00Z', status: 'sent' }),
    ]))

    applyMessagesRead(client, 'c1', '2026-12-02T10:02:00Z')

    expect([byId(client, 'a').status, byId(client, 'b').status, byId(client, 'c').status]).toEqual(['seen', null, 'sent'])
  })

  it('delivered does not downgrade seen', () => {
    const client = new QueryClient()
    client.setQueryData(messagesKey('c1'), pages([
      message('a', '1', true, { status: 'seen' }),
      message('b', '2', true, { status: 'sent' }),
    ]))
    applyMessagesDelivered(client, 'c1', '2026-12-02T11:00:00Z')
    expect([byId(client, 'a').status, byId(client, 'b').status]).toEqual(['seen', 'delivered'])
  })

  it('replaces an updated message', () => {
    const client = new QueryClient()
    client.setQueryData(messagesKey('c1'), pages([message('a', 'Səhv', false)]))
    applyMessageUpdated(client, message('a', '', false, { isDeleted: true }))
    expect(byId(client, 'a').isDeleted).toBe(true)
  })
})

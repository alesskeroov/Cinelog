import { QueryClient } from '@tanstack/react-query'
import { describe, expect, it } from 'vitest'
import { message } from '@/test/fixtures/chat'
import { applyIncomingMessage } from './applyIncoming'

describe('applyIncomingMessage', () => {
  it('appends to an open conversation once', () => {
    const client = new QueryClient()
    client.setQueryData(['conversations', 'c1', 'messages'], [message('m1', 'Salam', false)])

    applyIncomingMessage(client, message('m2', 'Necəsən?', false))
    applyIncomingMessage(client, message('m2', 'Necəsən?', false))   // təkrar hadisə

    expect(client.getQueryData<{ id: string }[]>(['conversations', 'c1', 'messages'])!.map(m => m.id)).toEqual(['m1', 'm2'])
  })

  it('does not create a cache entry for unopened conversations', () => {
    const client = new QueryClient()
    applyIncomingMessage(client, message('m1', 'Salam', false))
    expect(client.getQueryData(['conversations', 'c1', 'messages'])).toBeUndefined()
  })
})

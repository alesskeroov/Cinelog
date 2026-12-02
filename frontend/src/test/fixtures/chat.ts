import type { ConversationDto, MessageDto } from '@/api/types'

export const conversation = (overrides: Partial<ConversationDto> = {}): ConversationDto => ({
  id: 'c1', other: { userName: 'nigar', displayName: 'Nigar', avatarUrl: null }, status: 'Active', isInitiator: true,
  lastMessage: { body: 'Salam!', isMine: false, sentAt: '2026-12-02T10:00:00Z', isDeleted: false, titleName: null },
  lastMessageAt: '2026-12-02T10:00:00Z', unread: 0, requestMessagesLeft: null, otherOnline: false, myLastReadAt: null, ...overrides,
})

export const message = (id: string, body: string, isMine: boolean, overrides: Partial<MessageDto> = {}): MessageDto => ({
  id, conversationId: 'c1', senderUserName: isMine ? 'aysel' : 'nigar', body, sentAt: '2026-12-02T10:00:00Z', isMine,
  editedAt: null, isDeleted: false, status: isMine ? 'sent' : null, title: null, ...overrides,
})

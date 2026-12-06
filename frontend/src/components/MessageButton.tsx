import { MessageCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { Button } from '@/components/ui/button'

type Props = { userName: string; conversationId: string | null }

/**
 * "Mesaj yaz": həmişə mesajlar bölməsində açılır (Instagram kimi). Yazışma varsa onu açır,
 * yoxdursa boş söhbət ekranını — ilk mesaj orada yazılır və sorğu kimi gedir.
 */
export function MessageButton({ userName, conversationId }: Props) {
  const { t } = useTranslation()
  const navigate = useNavigate()

  return (
    <Button variant="secondary" className="min-h-11"
      onClick={() => navigate(conversationId ? `/messages/${conversationId}` : `/messages/new/${encodeURIComponent(userName)}`)}>
      <MessageCircle />{t('messages.start')}
    </Button>
  )
}

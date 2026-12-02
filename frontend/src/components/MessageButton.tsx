import { MessageCircle } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { useStartConversation } from '@/api/conversations'
import { errorMessage } from '@/api/problem'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'

type Props = { userName: string; displayName: string; conversationId: string | null }

/** "Mesaj yaz": söhbət varsa birbaşa açır, yoxdursa ilk mesaj pəncərəsi (sorğu kimi gedir). */
export function MessageButton({ userName, displayName, conversationId }: Props) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const start = useStartConversation()
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')

  const onClick = () => (conversationId ? navigate(`/messages/${conversationId}`) : setOpen(true))
  const submit = () => {
    const body = text.trim()
    if (!body) return
    start.mutate({ userName, body }, { onSuccess: c => navigate(`/messages/${c.id}`) })
  }

  return (
    <>
      <Button variant="secondary" className="min-h-11" onClick={onClick}>
        <MessageCircle />{t('messages.start')}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>{t('messages.startTitle', { name: displayName })}</DialogTitle>
            <DialogDescription>{t('messages.startHint')}</DialogDescription>
          </DialogHeader>
          <Textarea rows={4} maxLength={2000} placeholder={t('messages.startPlaceholder')} value={text}
            onChange={e => setText(e.target.value)} autoFocus />
          {start.isError && <p role="alert" className="text-sm text-destructive">{errorMessage(start.error, t)}</p>}
          <div className="flex justify-end">
            <Button onClick={submit} disabled={!text.trim() || start.isPending}
              className="min-h-11 bg-brand text-brand-foreground hover:bg-brand/90">{t('messages.send')}</Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}

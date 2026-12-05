import { MessageCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router'
import { ConversationList } from '@/components/chat/ConversationList'
import { ConversationView } from '@/components/chat/ConversationView'
import { cn } from '@/lib/utils'

/**
 * Kompüter: yan menyu + söhbətlər + açıq söhbət (3 sütun).
 * Telefon: ya siyahı, ya söhbət (ayrı ekranlar).
 */
export function MessagesPage() {
  const { t } = useTranslation()
  const { id } = useParams()

  return (
    <div className="-mx-4 -my-6 flex h-[calc(100svh-3.5rem-5rem)] overflow-hidden md:-my-10 md:h-[calc(100svh-4rem)] md:mx-0 md:border-x md:border-border">
      <aside className={cn('w-full border-r border-border md:block md:w-[22rem] md:shrink-0', id && 'hidden')}>
        <ConversationList />
      </aside>
      <section className={cn('min-w-0 flex-1', !id && 'hidden md:flex')}>
        {id ? <div className="h-full w-full"><ConversationView key={id} id={id} /></div> : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-3 text-muted-foreground">
            <MessageCircle className="size-8" />
            <p className="text-sm">{t('messages.pick')}</p>
          </div>
        )}
      </section>
    </div>
  )
}

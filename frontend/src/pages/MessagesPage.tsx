import { MessageCircle } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router'
import { ConversationList } from '@/components/chat/ConversationList'
import { ConversationView } from '@/components/chat/ConversationView'
import { DraftConversation } from '@/components/chat/DraftConversation'
import { cn } from '@/lib/utils'

/**
 * Kompüter: yan menyu + söhbətlər + açıq söhbət (3 sütun).
 * Telefon: ya siyahı, ya söhbət (söhbət tam ekran — alt menyu onu örtmür).
 */
export function MessagesPage() {
  const { t } = useTranslation()
  const { id: conversationId, userName: draftWith } = useParams()
  // Açıq söhbət: ya mövcud yazışma, ya da hələ yazışma olmayan adamla boş ekran
  const id = conversationId ?? (draftWith && `new:${draftWith}`)

  return (
    <div className="-mx-4 -mt-5 flex md:mx-0 md:-my-10 md:h-[calc(100svh-4rem)] md:overflow-hidden md:border-x md:border-border">
      <aside className={cn('w-full border-r border-border md:block md:w-[22rem] md:shrink-0', id && 'hidden')}>
        <ConversationList />
      </aside>
      {/* Telefonda açıq söhbət tam ekrandır (sosial şəbəkələrdəki kimi): başlıq və alt menyu gizlənir */}
      <section className={cn('min-w-0 flex-1', !id ? 'hidden md:flex' : 'fixed inset-0 z-50 bg-background pt-[env(safe-area-inset-top)] md:static md:z-auto md:pt-0')}>
        {id ? (
          <div className="h-full w-full">
            {conversationId ? <ConversationView key={conversationId} id={conversationId} />
              : <DraftConversation key={draftWith} userName={draftWith!} />}
          </div>
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center gap-3 text-muted-foreground">
            <MessageCircle className="size-8" />
            <p className="text-sm">{t('messages.pick')}</p>
          </div>
        )}
      </section>
    </div>
  )
}

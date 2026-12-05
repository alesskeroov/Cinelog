import { Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useDeleteLog, useMyLogs } from '@/api/logs'
import type { MyLogDto } from '@/api/types'
import { Button } from '@/components/ui/button'
import { ConfirmDialog } from './ConfirmDialog'
import { StarRating } from './StarRating'

const formatDate = (iso: string) =>
  new Intl.DateTimeFormat('az-AZ', { dateStyle: 'medium' }).format(new Date(`${iso}T00:00:00`))

export function MyLogsList({ titleId, onEdit }: { titleId: string; onEdit: (log: MyLogDto) => void }) {
  const { t } = useTranslation()
  const logs = useMyLogs(titleId)
  const remove = useDeleteLog()
  const [toDelete, setToDelete] = useState<MyLogDto | null>(null)

  if (!logs.data?.length) return null

  return (
    <section id="my-activity" className="mt-10 scroll-mt-20">
      <h2 className="text-lg font-semibold">{t('log.mine')}</h2>
      <ul className="mt-4 flex flex-col gap-3">
        {logs.data.map(log => (
          <li key={log.id} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4 sm:flex-row sm:items-start">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-3">
                {log.rating !== null && <StarRating value={log.rating} onChange={() => {}} size="sm" disabled />}
                {log.watchedOn && <span className="text-sm text-muted-foreground">{formatDate(log.watchedOn)}</span>}
                {log.isRewatch && <span className="rounded-full bg-accent px-2 py-0.5 text-xs">{t('log.rewatchBadge')}</span>}
                {log.containsSpoilers && <span className="rounded-full bg-destructive/15 px-2 py-0.5 text-xs text-destructive">{t('log.spoilerBadge')}</span>}
              </div>
              {log.review && <p className="mt-2 text-sm whitespace-pre-line break-words">{log.review}</p>}
            </div>
            <div className="flex gap-1">
              <Button variant="ghost" className="min-h-11" onClick={() => onEdit(log)}><Pencil />{t('log.edit')}</Button>
              <Button variant="ghost" className="min-h-11 text-destructive" onClick={() => setToDelete(log)}><Trash2 />{t('log.delete')}</Button>
            </div>
          </li>
        ))}
      </ul>

      <ConfirmDialog open={toDelete !== null} onOpenChange={open => !open && setToDelete(null)}
        title={t('log.deleteTitle')} description={t('log.deleteText')} confirmLabel={t('log.delete')}
        onConfirm={() => toDelete && remove.mutate(toDelete.id)} />
    </section>
  )
}

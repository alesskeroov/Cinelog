import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useReport, type ReportReason } from '@/api/moderation'
import { errorMessage } from '@/api/problem'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'

const REASONS: ReportReason[] = ['Spam', 'Harassment', 'FakeProfile', 'Other']

type Props = { userName: string; conversationId: string | null; open: boolean; onOpenChange: (open: boolean) => void }

export function ReportDialog({ userName, conversationId, open, onOpenChange }: Props) {
  const { t } = useTranslation()
  const report = useReport()
  const [reason, setReason] = useState<ReportReason | null>(null)
  const [note, setNote] = useState('')

  const submit = () => {
    if (!reason) return
    report.mutate({ userName, conversationId, reason, note: note.trim() || null })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('moderation.reportTitle')}</DialogTitle>
          <DialogDescription>{t('moderation.reportHint')}</DialogDescription>
        </DialogHeader>

        {report.isSuccess ? (
          <p role="status" className="text-sm">{t('moderation.reported')}</p>
        ) : (
          <div className="flex flex-col gap-4">
            <fieldset className="flex flex-col gap-2">
              {REASONS.map(r => (
                <label key={r} className="flex min-h-10 cursor-pointer items-center gap-3 rounded-lg px-2 hover:bg-accent">
                  <input type="radio" name="reason" value={r} checked={reason === r} onChange={() => setReason(r)}
                    className="size-4 accent-[var(--brand)]" />
                  {t(`moderation.reason.${r}`)}
                </label>
              ))}
            </fieldset>
            <div className="flex flex-col gap-2">
              <Label htmlFor="report-note">{t('moderation.note')}</Label>
              <Textarea id="report-note" rows={3} maxLength={1000} value={note} onChange={e => setNote(e.target.value)} />
            </div>
            {report.isError && <p role="alert" className="text-sm text-destructive">{errorMessage(report.error, t)}</p>}
            <div className="flex justify-end gap-2">
              <Button variant="ghost" className="min-h-11" onClick={() => onOpenChange(false)}>{t('moderation.cancel')}</Button>
              <Button className="min-h-11" disabled={!reason || report.isPending} onClick={submit}>{t('moderation.send')}</Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}

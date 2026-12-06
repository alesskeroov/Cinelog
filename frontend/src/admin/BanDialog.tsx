import { useState } from 'react'
import { useBanUser, type BanDays } from '@/api/admin'
import { errorMessage } from '@/api/problem'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import i18n from '@/i18n'

const REASON_MAX = 500
const DURATIONS: { value: BanDays; label: string }[] = [
  { value: 1, label: '1 gün' },
  { value: 7, label: '7 gün' },
  { value: 30, label: '30 gün' },
  { value: null, label: 'Daimi' },
]

type Props = { userName: string; open: boolean; onOpenChange: (open: boolean) => void; onDone?: () => void }

/** Ban: müddət + mütləq səbəb. Banlanan şəxs səbəbi giriş səhifəsində görür. */
export function BanDialog({ userName, open, onOpenChange, onDone }: Props) {
  const ban = useBanUser()
  const [days, setDays] = useState<BanDays>(7)
  const [reason, setReason] = useState('')
  const trimmed = reason.trim()

  const submit = () =>
    ban.mutate({ userName, days, reason: trimmed }, {
      onSuccess: () => { onOpenChange(false); setReason(''); onDone?.() },
    })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>@{userName} banlansın?</DialogTitle>
          <DialogDescription>
            Daxil ola bilməyəcək, açıq sessiyaları bağlanacaq. Ona qarşı açıq şikayətlər də bağlanacaq. Yazdıqları görünməyə davam edir.
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col gap-4">
          <fieldset className="flex flex-wrap gap-2">
            <legend className="mb-2 text-sm font-medium">Müddət</legend>
            {DURATIONS.map(d => (
              <label key={String(d.value)}
                className="flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-border px-3 text-sm has-checked:border-foreground">
                <input type="radio" name="ban-days" checked={days === d.value} onChange={() => setDays(d.value)} />
                {d.label}
              </label>
            ))}
          </fieldset>

          <div className="flex flex-col gap-2">
            <Label htmlFor="ban-reason">Səbəb (istifadəçi görəcək)</Label>
            <Textarea id="ban-reason" value={reason} maxLength={REASON_MAX} rows={3} onChange={e => setReason(e.target.value)} />
            <span className="self-end text-xs text-muted-foreground">{reason.length}/{REASON_MAX}</span>
          </div>

          {ban.isError && <p role="alert" className="text-sm text-destructive">{errorMessage(ban.error, i18n.t)}</p>}

          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => onOpenChange(false)}>Ləğv et</Button>
            <Button variant="destructive" disabled={!trimmed || ban.isPending} onClick={submit}>Banla</Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

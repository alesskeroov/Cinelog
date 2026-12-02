import { Lock, Plus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useCreateList, useMyListOptions, useToggleListItem } from '@/api/lists'
import { errorMessage } from '@/api/problem'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'

type Props = { titleId: string; open: boolean; onOpenChange: (open: boolean) => void }

/**
 * Film səhifəsindən: öz siyahılarım işarə qutuları ilə. İşarəni dəyişmək dərhal əlavə edir/çıxarır.
 * Altda yeni siyahı yaratmaq (film onunla birlikdə əlavə olunur).
 */
export function AddToListDialog({ titleId, open, onOpenChange }: Props) {
  const { t } = useTranslation()
  const options = useMyListOptions(titleId, open)
  const toggle = useToggleListItem()
  const create = useCreateList()
  const [name, setName] = useState('')
  const [isPublic, setIsPublic] = useState(true)
  const error = toggle.error ?? create.error

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    create.mutate({ name, description: null, isPublic, items: [{ titleId, note: null }] }, {
      onSuccess: () => { setName(''); setIsPublic(true) },
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader><DialogTitle>{t('lists.dialog.title')}</DialogTitle></DialogHeader>

        {error && <p role="alert" className="text-sm text-destructive">{errorMessage(error, t)}</p>}
        {options.isSuccess && options.data.length === 0 && <p className="text-sm text-muted-foreground">{t('lists.dialog.none')}</p>}

        <ul className="flex max-h-[45svh] flex-col overflow-y-auto">
          {options.data?.map(o => (
            <li key={o.id}>
              <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-md px-2 hover:bg-accent">
                <Checkbox checked={o.containsTitle} disabled={toggle.isPending}
                  onCheckedChange={v => toggle.mutate({ listId: o.id, titleId, add: v === true })} />
                <span className="min-w-0 flex-1 truncate text-sm">{o.name}</span>
                {!o.isPublic && <Lock className="size-3.5 text-muted-foreground" aria-label={t('lists.private')} />}
                <span className="text-xs text-muted-foreground">{t('lists.films', { count: o.filmCount })}</span>
              </label>
            </li>
          ))}
        </ul>

        <form onSubmit={submit} className="flex flex-col gap-3 border-t border-border pt-4">
          <Input value={name} onChange={e => setName(e.target.value)} maxLength={100} className="min-h-11"
            placeholder={t('lists.dialog.newName')} aria-label={t('lists.dialog.newName')} />
          <div className="flex items-center justify-between gap-3">
            <label className="flex min-h-11 items-center gap-2 text-sm">
              <Checkbox checked={isPublic} onCheckedChange={v => setIsPublic(v === true)} />
              {t('lists.public')}
            </label>
            <Button type="submit" disabled={!name.trim() || create.isPending} className="min-h-11">
              <Plus />{t('lists.dialog.create')}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

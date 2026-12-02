import { Check } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage } from '@/api/problem'
import type { TitleRefDto } from '@/api/types'
import { useSetFavorites, useUserRatings } from '@/api/users'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { cn } from '@/lib/utils'
import { Poster } from './Poster'

const MAX = 4

type Props = { userName: string; current: TitleRefDto[]; open: boolean; onOpenChange: (open: boolean) => void }

/** Qiymətləndirilmiş filmlərdən 4-ə qədər seçim; sıra = seçim sırası. */
export function FavoritesDialog({ userName, current, open, onOpenChange }: Props) {
  const { t } = useTranslation()
  const ratings = useUserRatings(userName, open)
  const save = useSetFavorites(userName)
  const [selected, setSelected] = useState<string[]>(() => current.map(c => c.id))

  const titles = ratings.data?.pages.flatMap(p => p.items.map(i => i.title)) ?? []

  const toggle = (id: string) =>
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : prev.length < MAX ? [...prev, id] : prev)

  const submit = () => save.mutate(selected, { onSuccess: () => onOpenChange(false) })

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t('profile.favoritesTitle')}</DialogTitle>
          <DialogDescription>{t('profile.favoritesHint')}</DialogDescription>
        </DialogHeader>

        {save.isError && <p role="alert" className="text-sm text-destructive">{errorMessage(save.error, t)}</p>}
        {ratings.isSuccess && titles.length === 0 && <p className="text-sm text-muted-foreground">{t('profile.favoritesNone')}</p>}

        <div className="grid max-h-[55svh] grid-cols-3 gap-3 overflow-y-auto sm:grid-cols-4">
          {titles.map(title => {
            const index = selected.indexOf(title.id)
            const chosen = index >= 0
            return (
              <button key={title.id} type="button" aria-pressed={chosen} onClick={() => toggle(title.id)}
                disabled={!chosen && selected.length >= MAX} className="relative flex flex-col gap-1 text-left disabled:opacity-40">
                <Poster path={title.posterPath} name={title.name} year={title.releaseYear} mediaType={title.mediaType} className={cn(chosen && 'ring-2 ring-brand')} />
                {chosen && (
                  <span className="absolute top-1 right-1 flex size-6 items-center justify-center rounded-full bg-brand text-xs font-semibold text-brand-foreground">
                    {index + 1}
                  </span>
                )}
                <span className="line-clamp-1 text-xs">{title.name}</span>
              </button>
            )
          })}
        </div>

        <div className="flex justify-end gap-2">
          <Button variant="ghost" className="min-h-11" onClick={() => onOpenChange(false)}>{t('profile.cancel')}</Button>
          <Button onClick={submit} disabled={save.isPending} className="min-h-11 bg-brand text-brand-foreground hover:bg-brand/90">
            <Check />{t('profile.save')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

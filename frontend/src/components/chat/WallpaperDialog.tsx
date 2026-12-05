import { Check, ImageOff, Loader2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useUserRatings } from '@/api/users'
import { Pagination } from '@/components/Pagination'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { backdropSmallUrl } from '@/lib/tmdbImage'
import { usePager } from '@/lib/usePager'
import { cn } from '@/lib/utils'
import type { Wallpaper } from './chatWallpaper'

type Props = {
  userName: string
  open: boolean
  onOpenChange: (open: boolean) => void
  value: Wallpaper | null
  onPick: (value: Wallpaper | null) => void
}

/** Söhbət fonu seçimi — profil bannerindəki kimi: qiymətləndirdiyin filmlərin kadrları. */
export function WallpaperDialog({ userName, open, onOpenChange, value, onPick }: Props) {
  const { t } = useTranslation()
  const ratings = useUserRatings(userName, open)
  const pager = usePager(ratings, userName, 'wallpaper-grid')
  const options = pager.items.map(r => r.title).filter(title => title.backdropPath)

  const pick = (next: Wallpaper | null) => {
    onPick(next)
    onOpenChange(false)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t('messages.wallpaper')}</DialogTitle>
          <DialogDescription>{t('messages.wallpaperHint')}</DialogDescription>
        </DialogHeader>

        {ratings.isLoading && <Loader2 className="mx-auto size-5 animate-spin text-muted-foreground" />}
        {ratings.isSuccess && options.length === 0 && pager.page === 1 && (
          <p className="text-sm text-muted-foreground">{t('messages.wallpaperEmpty')}</p>
        )}

        <div id="wallpaper-grid" className="grid max-h-[50svh] grid-cols-2 gap-2 overflow-y-auto pr-1 sm:grid-cols-3">
          <button type="button" aria-pressed={value === null} onClick={() => pick(null)}
            className={cn('flex aspect-video flex-col items-center justify-center gap-1 rounded-lg text-xs text-muted-foreground ring-1 ring-border transition',
              value === null && 'ring-2 ring-brand')}>
            <ImageOff className="size-5" />{t('messages.wallpaperNone')}
          </button>
          {options.map(title => (
            <button key={title.id} type="button" aria-pressed={value?.titleId === title.id} title={title.name}
              onClick={() => pick({ titleId: title.id, path: title.backdropPath! })}
              className={cn('group relative aspect-video overflow-hidden rounded-lg ring-1 ring-border transition',
                value?.titleId === title.id && 'ring-2 ring-brand')}>
              <img src={backdropSmallUrl(title.backdropPath)!} alt="" loading="lazy" className="size-full object-cover transition-transform group-hover:scale-105" />
              <span className="absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-black/80 to-transparent px-2 pt-4 pb-1 text-left text-[11px] text-white">
                {title.name}
              </span>
              {value?.titleId === title.id && (
                <Check className="absolute top-1.5 right-1.5 size-5 rounded-full bg-brand p-0.5 text-brand-foreground" />
              )}
            </button>
          ))}
        </div>
        <Pagination page={pager.page} hasMore={pager.hasMore} disabled={pager.loading} onChange={pager.go} />
      </DialogContent>
    </Dialog>
  )
}

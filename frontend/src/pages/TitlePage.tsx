import { Plus } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate, useParams } from 'react-router'
import { errorMessage } from '@/api/problem'
import { useTitle } from '@/api/titles'
import { useAuth } from '@/auth/useAuth'
import type { MyLogDto } from '@/api/types'
import { ErrorState } from '@/components/ErrorState'
import { LogDialog } from '@/components/LogDialog'
import { MyLogsList } from '@/components/MyLogsList'
import { TitleReviews } from '@/components/TitleReviews'
import { Poster } from '@/components/Poster'
import { Button } from '@/components/ui/button'
import { backdropUrl } from '@/lib/tmdbImage'

export function TitlePage() {
  const { id = '' } = useParams()
  const { t } = useTranslation()
  const { status } = useAuth()
  const navigate = useNavigate()
  const title = useTitle(id)
  const [dialog, setDialog] = useState<{ open: boolean; existing?: MyLogDto }>({ open: false })

  if (title.isPending) return <p className="text-sm text-muted-foreground">{t('common.loading')}</p>
  if (title.isError) return <ErrorState message={errorMessage(title.error, t)} />

  const data = title.data
  const backdrop = backdropUrl(data.backdropPath)
  const type = t(data.mediaType === 'Movie' ? 'title.movie' : 'title.tvShow')

  const onLog = () => {
    if (status !== 'authenticated') {
      navigate(`/login?next=${encodeURIComponent(`/titles/${id}`)}`)
      return
    }
    setDialog({ open: true })
  }

  return (
    <article>
      <div className="relative -mx-4 -mt-6 h-48 overflow-hidden bg-card md:-mx-8 md:-mt-10 md:h-72 md:rounded-b-2xl">
        {backdrop && <img src={backdrop} alt="" className="size-full object-cover opacity-60" />}
        <div className="absolute inset-0 bg-gradient-to-t from-background via-background/40 to-transparent" />
      </div>

      <div className="relative -mt-24 flex flex-col gap-6 md:-mt-32 md:flex-row md:items-end">
        <Poster path={data.posterPath} name={data.name} year={data.releaseYear} mediaType={data.mediaType} className="w-32 shrink-0 shadow-xl md:w-48" />
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-semibold break-words md:text-3xl">{data.name}</h1>
          {data.originalName && data.originalName !== data.name && (
            <p className="mt-1 text-sm text-muted-foreground">{data.originalName}</p>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
            {data.releaseYear && <span>{data.releaseYear}</span>}
            <span>·</span>
            <span>{type}</span>
            {data.isAnime && <span className="rounded-full bg-brand/15 px-2 py-0.5 text-xs font-medium text-brand">{t('title.anime')}</span>}
          </div>
        </div>
        <Button onClick={onLog} className="min-h-11 bg-brand text-brand-foreground hover:bg-brand/90">
          <Plus />{t('title.log')}
        </Button>
      </div>

      {data.overview && <p className="mt-8 max-w-2xl leading-relaxed text-muted-foreground">{data.overview}</p>}

      {status === 'authenticated' && (
        <>
          <MyLogsList titleId={data.id} onEdit={log => setDialog({ open: true, existing: log })} />
          <LogDialog title={data} existing={dialog.existing} open={dialog.open}
            onOpenChange={open => setDialog(open ? { ...dialog, open } : { open: false })} />
        </>
      )}

      <TitleReviews titleId={data.id} />
    </article>
  )
}

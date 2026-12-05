import { useTranslation } from 'react-i18next'
import { useTitleLikeStatus, useToggleLike } from '@/api/likes'
import { useCreateLog, useUpdateLog } from '@/api/logs'
import type { MyLogDto, UpdateLogRequest } from '@/api/types'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@/components/ui/drawer'
import { DESKTOP_QUERY, useMediaQuery } from '@/hooks/useMediaQuery'
import { LogForm, type LogFormTitle } from './LogForm'

type Props = {
  title: LogFormTitle & { id: string }
  existing?: MyLogDto
  /** Filmin artıq qeydi var (yeni qeyddə "əvvəl də izləmişəm" seçili gəlir) */
  hasLogs?: boolean
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Letterboxd-un "I watched…" pəncərəsi: kompüterdə geniş dialoq, telefonda aşağıdan açılan panel. */
export function LogDialog({ title, existing, hasLogs, open, onOpenChange }: Props) {
  const { t } = useTranslation()
  const isDesktop = useMediaQuery(DESKTOP_QUERY)
  const create = useCreateLog()
  const update = useUpdateLog()
  const likeStatus = useTitleLikeStatus(title.id, open)
  const toggleLike = useToggleLike('titles', title.id)
  const mutation = existing ? update : create

  const close = () => {
    create.reset()
    update.reset()
    onOpenChange(false)
  }

  const submit = (body: UpdateLogRequest, liked: boolean | undefined) => {
    const options = {
      onSuccess: () => {
        if (liked !== undefined && liked !== likeStatus.data?.liked) toggleLike.mutate(liked)
        close()
      },
    }
    if (existing) update.mutate({ id: existing.id, body }, options)
    else create.mutate({ titleId: title.id, ...body }, options)
  }

  const heading = t(existing ? 'log.editTitle' : 'log.iWatched')
  const form = (
    <LogForm key={`${existing?.id ?? 'new'}-${open}`} title={title} existing={existing} hasLogs={hasLogs}
      liked={likeStatus.data?.liked} pending={mutation.isPending} error={mutation.error} onSubmit={submit} />
  )
  const onChange = (next: boolean) => (next ? onOpenChange(true) : close())

  if (isDesktop) {
    return (
      <Dialog open={open} onOpenChange={onChange}>
        <DialogContent className="gap-0 overflow-hidden p-0 sm:max-w-4xl">
          <DialogHeader className="border-b border-border px-8 py-5 text-left">
            <DialogTitle className="text-lg font-bold">{heading}</DialogTitle>
            <DialogDescription className="sr-only">{title.name}</DialogDescription>
          </DialogHeader>
          {form}
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <Drawer open={open} onOpenChange={onChange}>
      <DrawerContent>
        <DrawerHeader className="text-left">
          <DrawerTitle>{heading}</DrawerTitle>
          <DrawerDescription className="sr-only">{title.name}</DrawerDescription>
        </DrawerHeader>
        <div className="max-h-[80svh] overflow-y-auto px-4 pb-4">{form}</div>
      </DrawerContent>
    </Drawer>
  )
}

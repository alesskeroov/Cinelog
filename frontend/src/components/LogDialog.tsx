import { useTranslation } from 'react-i18next'
import { useCreateLog, useUpdateLog } from '@/api/logs'
import type { MyLogDto, UpdateLogRequest } from '@/api/types'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@/components/ui/drawer'
import { DESKTOP_QUERY, useMediaQuery } from '@/hooks/useMediaQuery'
import { LogForm } from './LogForm'
import { Poster } from './Poster'

type Props = {
  title: { id: string; name: string; posterPath: string | null }
  existing?: MyLogDto
  open: boolean
  onOpenChange: (open: boolean) => void
}

/** Kompüterdə ortada dialoq, telefonda aşağıdan açılan panel. */
export function LogDialog({ title, existing, open, onOpenChange }: Props) {
  const { t } = useTranslation()
  const isDesktop = useMediaQuery(DESKTOP_QUERY)
  const create = useCreateLog()
  const update = useUpdateLog()
  const mutation = existing ? update : create

  const close = () => {
    create.reset()
    update.reset()
    onOpenChange(false)
  }

  const submit = (body: UpdateLogRequest) => {
    const options = { onSuccess: close }
    if (existing) update.mutate({ id: existing.id, body }, options)
    else create.mutate({ titleId: title.id, ...body }, options)
  }

  const form = (
    <LogForm key={existing?.id ?? 'new'} existing={existing} pending={mutation.isPending} error={mutation.error}
      onSubmit={submit} onCancel={close} />
  )
  const onChange = (next: boolean) => (next ? onOpenChange(true) : close())

  if (isDesktop) {
    return (
      <Dialog open={open} onOpenChange={onChange}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader className="flex-row items-center gap-3 text-left">
            <Poster path={title.posterPath} name={title.name} className="w-12 shrink-0" />
            <div className="min-w-0">
              <DialogTitle className="truncate">{title.name}</DialogTitle>
              <DialogDescription>{t('log.question')}</DialogDescription>
            </div>
          </DialogHeader>
          {form}
        </DialogContent>
      </Dialog>
    )
  }

  return (
    <Drawer open={open} onOpenChange={onChange}>
      <DrawerContent>
        <DrawerHeader className="flex-row items-center gap-3 text-left">
          <Poster path={title.posterPath} name={title.name} className="w-12 shrink-0" />
          <div className="min-w-0">
            <DrawerTitle className="truncate">{title.name}</DrawerTitle>
            <DrawerDescription>{t('log.question')}</DrawerDescription>
          </div>
        </DrawerHeader>
        <div className="max-h-[75svh] overflow-y-auto px-4 pb-6">{form}</div>
      </DrawerContent>
    </Drawer>
  )
}

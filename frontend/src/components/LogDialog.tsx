import { useTranslation } from 'react-i18next'
import { useCreateLog, useUpdateLog } from '@/api/logs'
import type { MyLogDto, UpdateLogRequest } from '@/api/types'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@/components/ui/drawer'
import { DESKTOP_QUERY, useMediaQuery } from '@/hooks/useMediaQuery'
import { LogForm } from './LogForm'

type Props = { titleId: string; existing?: MyLogDto; open: boolean; onOpenChange: (open: boolean) => void }

/** Kompüterdə ortada dialoq, telefonda aşağıdan açılan panel. */
export function LogDialog({ titleId, existing, open, onOpenChange }: Props) {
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
    else create.mutate({ titleId, ...body }, options)
  }

  const title = t(existing ? 'log.editTitle' : 'log.newTitle')
  const form = (
    <LogForm key={existing?.id ?? 'new'} existing={existing} pending={mutation.isPending} error={mutation.error}
      onSubmit={submit} onCancel={close} />
  )
  const onChange = (next: boolean) => (next ? onOpenChange(true) : close())

  if (isDesktop) {
    return (
      <Dialog open={open} onOpenChange={onChange}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{title}</DialogTitle>
            <DialogDescription>{t('log.description')}</DialogDescription>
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
          <DrawerTitle>{title}</DrawerTitle>
          <DrawerDescription>{t('log.description')}</DrawerDescription>
        </DrawerHeader>
        <div className="max-h-[75svh] overflow-y-auto px-4 pb-6">{form}</div>
      </DrawerContent>
    </Drawer>
  )
}

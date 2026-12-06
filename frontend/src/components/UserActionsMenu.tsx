import { Ban, Flag, MoreHorizontal } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router'
import { useBlock } from '@/api/moderation'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { ConfirmDialog } from './ConfirmDialog'
import { ReportDialog } from './ReportDialog'

type Props = {
  userName: string; displayName: string; conversationId?: string | null
  /** Menyunun əvvəlinə əlavə sətirlər (məs. söhbətdə telefonda "Fon") */
  extraItems?: ReactNode
  triggerClassName?: string
}

/** "⋯" menyusu: Blokla (təsdiqlə) və Şikayət et. Profildə və söhbət başlığında istifadə olunur. */
export function UserActionsMenu({ userName, displayName, conversationId = null, extraItems, triggerClassName = 'size-11' }: Props) {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const block = useBlock(userName)
  const [confirmBlock, setConfirmBlock] = useState(false)
  const [reporting, setReporting] = useState(false)

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className={triggerClassName} aria-label={t('moderation.more')}><MoreHorizontal /></Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {extraItems}
          <DropdownMenuItem onSelect={() => setReporting(true)}><Flag />{t('moderation.report')}</DropdownMenuItem>
          <DropdownMenuItem onSelect={() => setConfirmBlock(true)} className="text-destructive focus:text-destructive">
            <Ban />{t('moderation.block')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <ConfirmDialog open={confirmBlock} onOpenChange={setConfirmBlock}
        title={t('moderation.blockTitle', { name: displayName })} description={t('moderation.blockText')}
        confirmLabel={t('moderation.block')}
        onConfirm={() => block.mutate(undefined, { onSuccess: () => navigate('/', { replace: true }) })} />

      {reporting && (
        <ReportDialog userName={userName} conversationId={conversationId} open={reporting} onOpenChange={setReporting} />
      )}
    </>
  )
}

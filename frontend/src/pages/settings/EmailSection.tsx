import { MailCheck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { errorMessage, fieldErrors } from '@/api/problem'
import type { ProfileDto } from '@/api/types'
import { useCancelEmailChange, useRequestEmailChange } from '@/api/users'
import { FormField } from '@/components/FormField'
import { PasswordField } from '@/components/PasswordField'
import { toast } from '@/components/Toaster'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

/**
 * Profil tabındakı email: hazırkı ünvan + "Dəyiş". Yeni ünvana təsdiq linki gedir; təsdiqlənənə qədər
 * köhnə email qüvvədədir və burada "təsdiq gözlənilir" qeydi görünür (yenidən göndər / ləğv et).
 * Profil formasının İÇİNDƏ render olunur — buna görə düymələr type="button"-dur.
 */
export function EmailSection({ profile, fieldClass }: { profile: ProfileDto; fieldClass: string }) {
  const { t } = useTranslation()
  const cancel = useCancelEmailChange()
  const [dialogEmail, setDialogEmail] = useState<string | null>(null)
  const pending = profile.pendingEmail

  const cancelChange = () => cancel.mutate(undefined, { onSuccess: () => toast(t('settings.emailChangeCancelled')) })

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor="email">{t('settings.email')}</Label>
      <div className="flex gap-2">
        <Input id="email" type="email" value={profile.email ?? ''} readOnly className={fieldClass} />
        <Button type="button" variant="secondary" className="min-h-11 shrink-0" onClick={() => setDialogEmail('')}>
          {t('settings.emailChange')}
        </Button>
      </div>

      {pending && (
        <div role="status" className="flex flex-col gap-2 rounded-lg bg-brand/10 p-3 text-sm">
          <p className="flex items-start gap-2">
            <MailCheck className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
            <span>{t('settings.emailPending', { email: pending })}</span>
          </p>
          <div className="flex flex-wrap gap-x-4 gap-y-1 pl-6">
            <button type="button" onClick={() => setDialogEmail(pending)}
              className="min-h-8 font-medium text-brand hover:underline">{t('settings.emailResend')}</button>
            <button type="button" onClick={cancelChange} disabled={cancel.isPending}
              className="min-h-8 font-medium text-muted-foreground hover:text-foreground hover:underline">{t('settings.emailCancel')}</button>
          </div>
          {cancel.isError && <p role="alert" className="pl-6 text-destructive">{errorMessage(cancel.error, t)}</p>}
        </div>
      )}

      {dialogEmail !== null && (
        <ChangeEmailDialog initialEmail={dialogEmail} hasPassword={profile.hasPassword !== false}
          onClose={() => setDialogEmail(null)} />
      )}
    </div>
  )
}

function ChangeEmailDialog({ initialEmail, hasPassword, onClose }: { initialEmail: string; hasPassword: boolean; onClose: () => void }) {
  const { t } = useTranslation()
  const request = useRequestEmailChange()
  const [newEmail, setNewEmail] = useState(initialEmail)
  const [password, setPassword] = useState('')
  const errors = fieldErrors(request.error)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    // Dialoq portaldadır, amma React hadisəsi yenə də profil formasına "qalxır" — orada saxlama işləməsin
    e.stopPropagation()
    const email = newEmail.trim()
    request.mutate({ newEmail: email, currentPassword: hasPassword ? password : null }, {
      onSuccess: () => { toast(t('settings.emailLinkSent', { email })); onClose() },
    })
  }

  const generalError = request.isError && !errors.newEmail && !errors.currentPassword ? errorMessage(request.error, t) : null

  return (
    <Dialog open onOpenChange={o => { if (!o) onClose() }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('settings.emailChangeTitle')}</DialogTitle>
          <DialogDescription>{t('settings.emailChangeHint')}</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <FormField id="newEmail" type="email" label={t('settings.newEmail')} value={newEmail} required autoFocus
            autoComplete="email" maxLength={256} onChange={e => setNewEmail(e.target.value)} error={errors.newEmail} />
          {hasPassword && (
            <PasswordField id="emailCurrentPassword" autoComplete="current-password" label={t('settings.currentPassword')}
              value={password} required onChange={e => setPassword(e.target.value)} error={errors.currentPassword} />
          )}
          {generalError && <p role="alert" className="text-sm text-destructive">{generalError}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" className="min-h-11" onClick={onClose}>{t('settings.emailDialogCancel')}</Button>
            <Button type="submit" disabled={request.isPending || !newEmail.trim() || (hasPassword && !password)}
              className="min-h-11 bg-brand text-brand-foreground hover:bg-brand/90">
              {t('settings.emailSendLink')}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}

import { MailCheck } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { authApi } from '@/api/auth'
import { errorMessage } from '@/api/problem'
import { Button } from '@/components/ui/button'

/** "Poçt qutunu yoxla" bloku: hara getdiyini göstərir və linki yenidən göndərməyə imkan verir. */
export function CheckEmail({ email, text }: { email: string; text: string }) {
  const { t } = useTranslation()
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [error, setError] = useState<string | null>(null)

  const resend = async () => {
    setState('sending')
    setError(null)
    try {
      await authApi.resendConfirmation(email)
      setState('sent')
    } catch (e) {
      setState('idle')
      setError(errorMessage(e, t))
    }
  }

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-border p-5">
      <div className="flex items-start gap-3">
        <MailCheck className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden />
        <p className="text-sm">{text} <span className="font-medium break-all">{email}</span></p>
      </div>
      <p className="text-sm text-muted-foreground">{t('auth.checkSpam')}</p>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {state === 'sent'
        ? <p role="status" className="text-sm text-brand">{t('auth.resent')}</p>
        : <Button type="button" variant="outline" disabled={state === 'sending'} onClick={resend}>{t('auth.resend')}</Button>}
    </div>
  )
}

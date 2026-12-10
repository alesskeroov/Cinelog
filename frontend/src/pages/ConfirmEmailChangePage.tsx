import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router'
import { authApi } from '@/api/auth'
import { errorMessage } from '@/api/problem'
import { useAuth } from '@/auth/useAuth'
import { AuthLayout, authSwitchClass } from '@/components/AuthLayout'

/**
 * Yeni emaildəki link: /confirm-email-change?token=... → email dəyişir.
 * Girişsiz də işləyir (link başqa cihazda açıla bilər); daxil olubsa, menyudakı istifadəçi və profil yenilənir.
 */
export function ConfirmEmailChangePage() {
  const { t } = useTranslation()
  const { user, refreshUser } = useAuth()
  const client = useQueryClient()
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const [state, setState] = useState<'pending' | 'done' | { error: string }>(token ? 'pending' : { error: t('auth.linkInvalid') })
  // Token birdəfəlikdir: StrictMode effekti iki dəfə işlətsə də sorğu bir dəfə getsin
  const started = useRef(false)
  const signedIn = !!user

  useEffect(() => {
    if (!token || started.current) return
    started.current = true
    authApi.confirmEmailChange(token)
      .then(async () => {
        setState('done')
        if (signedIn) {
          await client.invalidateQueries({ queryKey: ['profile'] })
          await refreshUser().catch(() => {})
        }
      })
      .catch(e => setState({ error: errorMessage(e, t) }))
  }, [token, signedIn, client, refreshUser, t])

  const error = typeof state === 'object' ? state.error : null
  const subtitle = error ? t('auth.emailChangeFailed') : state === 'done' ? t('auth.emailChanged') : t('auth.emailChanging')

  return (
    <AuthLayout title={t('auth.emailChangeTitle')} subtitle={subtitle}>
      {error && <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>}
      {state === 'pending' && (
        <div role="status" aria-label={t('common.loading')} className="flex justify-center py-6">
          <span className="size-8 animate-spin rounded-full border-2 border-muted-foreground/30 border-t-brand" />
        </div>
      )}
      <p className={authSwitchClass}>
        {signedIn
          ? <Link to="/settings" className="font-medium text-brand hover:underline">{t('auth.toSettings')}</Link>
          : <Link to="/login" className="font-medium text-brand hover:underline">{t('auth.backToLogin')}</Link>}
      </p>
    </AuthLayout>
  )
}

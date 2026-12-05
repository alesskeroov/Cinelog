import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { errorMessage } from '@/api/problem'
import { useAuth } from '@/auth/useAuth'
import { AuthLayout, authSwitchClass } from '@/components/AuthLayout'

/** Emaildəki təsdiq linki: /verify-email?token=... → email təsdiqlənir, istifadəçi daxil olub onboarding-ə keçir. */
export function VerifyEmailPage() {
  const { t } = useTranslation()
  const { confirmEmail } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const [error, setError] = useState<string | null>(token ? null : t('auth.linkInvalid'))
  // Token birdəfəlikdir: StrictMode effekti iki dəfə işlətsə də sorğu bir dəfə getsin
  const started = useRef(false)

  useEffect(() => {
    if (!token || started.current) return
    started.current = true
    confirmEmail(token)
      .then(() => navigate('/onboarding', { replace: true }))
      .catch(e => setError(errorMessage(e, t)))
  }, [token, confirmEmail, navigate, t])

  return (
    <AuthLayout title={t('auth.verifyTitle')} subtitle={error ? t('auth.verifyFailed') : t('auth.verifying')}>
      {error ? (
        <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</p>
      ) : (
        <div role="status" aria-label={t('common.loading')} className="flex justify-center py-6">
          <span className="size-8 animate-spin rounded-full border-2 border-muted-foreground/30 border-t-brand" />
        </div>
      )}
      <p className={authSwitchClass}>
        <Link to="/login" className="font-medium text-brand hover:underline">{t('auth.backToLogin')}</Link>
      </p>
    </AuthLayout>
  )
}

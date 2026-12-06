import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'
import { isAccountBanned, isEmailNotConfirmed, type Problem } from '@/api/problem'
import { loginSchema, type LoginForm } from '@/auth/schemas'
import { useAuth } from '@/auth/useAuth'
import { useServerErrors } from '@/auth/useServerErrors'
import { AuthLayout, authSubmitClass } from '@/components/AuthLayout'
import { CheckEmail } from '@/components/CheckEmail'
import { FormField } from '@/components/FormField'
import { GoogleButton } from '@/components/GoogleButton'
import { PasswordField } from '@/components/PasswordField'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/checkbox'
import { safeNext } from '@/lib/safeNext'

export function LoginPage() {
  const { t, i18n } = useTranslation()
  const { status, login, loginWithGoogle } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = safeNext(params.get('next'))
  const [submitted, setSubmitted] = useState(false)
  // Parol düzdür, amma email təsdiqlənməyib → "linki yenidən göndər" bloku
  const [unconfirmedEmail, setUnconfirmedEmail] = useState<string | null>(null)
  const [banned, setBanned] = useState<Problem | null>(null)

  const { register, control, handleSubmit, setError, getValues, formState: { errors, isSubmitting } } =
    useForm<LoginForm>({ resolver: zodResolver(loginSchema(t)), defaultValues: { login: '', password: '', rememberMe: true } })
  const { formError, clearFormError, handleServerError } = useServerErrors(setError, ['login', 'password'])

  // Artıq daxil olubsa formanı göstərmirik (göndərmədən sonra yönləndirməni onSubmit edir)
  if (status === 'authenticated' && !submitted) return <Navigate to={next} replace />

  const onSubmit = async (form: LoginForm) => {
    clearFormError()
    setUnconfirmedEmail(null)
    setBanned(null)
    try {
      setSubmitted(true)
      await login(form)
      navigate(next, { replace: true })
    } catch (error) {
      setSubmitted(false)
      if (isAccountBanned(error)) return setBanned(error.problem)
      if (isEmailNotConfirmed(error) && form.login.includes('@')) setUnconfirmedEmail(form.login.trim())
      handleServerError(error)
    }
  }

  const onGoogle = async (idToken: string) => {
    clearFormError()
    try {
      setSubmitted(true)
      const isNew = await loginWithGoogle(idToken, getValues('rememberMe'))
      navigate(isNew ? '/onboarding' : next, { replace: true })
    } catch (error) {
      setSubmitted(false)
      if (isAccountBanned(error)) return setBanned(error.problem)
      handleServerError(error)
    }
  }

  return (
    <AuthLayout tabs title={t('auth.loginTitle')} subtitle={t('auth.loginSubtitle')}>
      <div className="flex flex-col gap-6">
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
          {banned && (
            <div role="alert" className="flex flex-col gap-1 rounded-lg bg-destructive/10 p-3 text-sm text-destructive">
              <p className="font-semibold">{t('auth.banned')}</p>
              {banned.reason && <p>{t('auth.bannedReason', { reason: banned.reason })}</p>}
              <p>{banned.until ? t('auth.bannedUntil', { date: new Date(banned.until).toLocaleString(i18n.language) }) : t('auth.bannedForever')}</p>
            </div>
          )}
          {formError && <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{formError}</p>}
          {unconfirmedEmail && <CheckEmail email={unconfirmedEmail} text={t('auth.unconfirmedText')} />}
          <FormField id="login" label={t('auth.login')} autoComplete="username" error={errors.login?.message} {...register('login')} />
          <PasswordField id="password" label={t('auth.password')} autoComplete="current-password"
            error={errors.password?.message} {...register('password')} />
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Controller control={control} name="rememberMe" render={({ field }) => (
                <Checkbox id="rememberMe" checked={field.value} onCheckedChange={v => field.onChange(v === true)} className="size-5" />
              )} />
              <label htmlFor="rememberMe" className="cursor-pointer text-sm select-none">{t('auth.rememberMe')}</label>
            </div>
            <Link to="/forgot-password" className="text-sm font-medium text-brand hover:underline">{t('auth.forgotLink')}</Link>
          </div>
          <Button type="submit" disabled={isSubmitting} className={authSubmitClass}>{t('auth.submitLogin')}</Button>
        </form>
        <GoogleButton onCredential={onGoogle} />
      </div>
    </AuthLayout>
  )
}

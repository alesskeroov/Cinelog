import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router'
import { loginSchema, type LoginForm } from '@/auth/schemas'
import { useAuth } from '@/auth/useAuth'
import { useServerErrors } from '@/auth/useServerErrors'
import { AuthLayout, authSubmitClass, authSwitchClass } from '@/components/AuthLayout'
import { FormField } from '@/components/FormField'
import { PasswordField } from '@/components/PasswordField'
import { Button } from '@/components/ui/button'
import { safeNext } from '@/lib/safeNext'

export function LoginPage() {
  const { t } = useTranslation()
  const { status, login } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = safeNext(params.get('next'))
  const [submitted, setSubmitted] = useState(false)

  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } =
    useForm<LoginForm>({ resolver: zodResolver(loginSchema(t)) })
  const { formError, clearFormError, handleServerError } = useServerErrors(setError, ['login', 'password'])

  // Artıq daxil olubsa formanı göstərmirik (göndərmədən sonra yönləndirməni onSubmit edir)
  if (status === 'authenticated' && !submitted) return <Navigate to={next} replace />

  const onSubmit = async (form: LoginForm) => {
    clearFormError()
    try {
      setSubmitted(true)
      await login(form)
      navigate(next, { replace: true })
    } catch (error) {
      setSubmitted(false)
      handleServerError(error)
    }
  }

  return (
    <AuthLayout title={t('auth.loginTitle')} subtitle={t('auth.loginSubtitle')}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
        {formError && <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{formError}</p>}
        <FormField id="login" label={t('auth.login')} autoComplete="username" error={errors.login?.message} {...register('login')} />
        <PasswordField id="password" label={t('auth.password')} autoComplete="current-password"
          error={errors.password?.message} {...register('password')} />
        <Button type="submit" disabled={isSubmitting} className={authSubmitClass}>{t('auth.submitLogin')}</Button>
      </form>
      <p className={authSwitchClass}>
        {t('auth.noAccount')}{' '}
        <Link to={`/register${params.size ? `?${params}` : ''}`} className="font-medium text-brand hover:underline">{t('auth.toRegister')}</Link>
      </p>
    </AuthLayout>
  )
}

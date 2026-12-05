import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Link, Navigate, useNavigate } from 'react-router'
import { registerSchema, type RegisterForm } from '@/auth/schemas'
import { useAuth } from '@/auth/useAuth'
import { useServerErrors } from '@/auth/useServerErrors'
import { AuthLayout, authSubmitClass, authSwitchClass } from '@/components/AuthLayout'
import { CheckEmail } from '@/components/CheckEmail'
import { FormField } from '@/components/FormField'
import { GoogleButton } from '@/components/GoogleButton'
import { PasswordField } from '@/components/PasswordField'
import { Button } from '@/components/ui/button'

export function RegisterPage() {
  const { t } = useTranslation()
  const { status, register: signUp, loginWithGoogle } = useAuth()
  const navigate = useNavigate()
  const [submitted, setSubmitted] = useState(false)
  // Qeydiyyat qəbul olundu, təsdiq linki bu emailə getdi
  const [pendingEmail, setPendingEmail] = useState<string | null>(null)

  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } =
    useForm<RegisterForm>({ resolver: zodResolver(registerSchema(t)) })
  const { formError, clearFormError, handleServerError } =
    useServerErrors(setError, ['userName', 'email', 'password'])

  if (status === 'authenticated' && !submitted) return <Navigate to="/" replace />

  if (pendingEmail) {
    return (
      <AuthLayout title={t('auth.checkEmailTitle')} subtitle={t('auth.checkEmailSubtitle')}>
        <CheckEmail email={pendingEmail} text={t('auth.checkEmailText')} />
        <p className={authSwitchClass}>
          <Link to="/login" className="font-medium text-brand hover:underline">{t('auth.toLogin')}</Link>
        </p>
      </AuthLayout>
    )
  }

  const onSubmit = async (form: RegisterForm) => {
    clearFormError()
    try {
      setSubmitted(true)
      const result = await signUp(form)
      if (result === 'pending') {
        setSubmitted(false)
        setPendingEmail(form.email.trim())
        return
      }
      navigate('/onboarding', { replace: true })   // yeni istifadəçi əvvəlcə filmləri qiymətləndirir
    } catch (error) {
      setSubmitted(false)
      handleServerError(error)
    }
  }

  const onGoogle = async (idToken: string) => {
    clearFormError()
    try {
      setSubmitted(true)
      const isNew = await loginWithGoogle(idToken, true)
      navigate(isNew ? '/onboarding' : '/', { replace: true })
    } catch (error) {
      setSubmitted(false)
      handleServerError(error)
    }
  }

  return (
    <AuthLayout title={t('auth.registerTitle')} subtitle={t('auth.registerSubtitle')}>
      <div className="flex flex-col gap-6">
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
          {formError && <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{formError}</p>}
          <FormField id="userName" label={t('auth.userName')} autoComplete="username" error={errors.userName?.message} {...register('userName')} />
          <FormField id="email" type="email" label={t('auth.email')} autoComplete="email" error={errors.email?.message} {...register('email')} />
          <PasswordField id="password" label={t('auth.password')} autoComplete="new-password"
            error={errors.password?.message} {...register('password')} />
          <Button type="submit" disabled={isSubmitting} className={authSubmitClass}>{t('auth.submitRegister')}</Button>
        </form>
        <GoogleButton onCredential={onGoogle} />
      </div>
      <p className={authSwitchClass}>
        {t('auth.hasAccount')}{' '}
        <Link to="/login" className="font-medium text-brand hover:underline">{t('auth.toLogin')}</Link>
      </p>
    </AuthLayout>
  )
}

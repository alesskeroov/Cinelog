import { zodResolver } from '@hookform/resolvers/zod'
import { CircleCheck } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router'
import { authApi } from '@/api/auth'
import { resetPasswordSchema, type ResetPasswordForm } from '@/auth/schemas'
import { useServerErrors } from '@/auth/useServerErrors'
import { AuthLayout, authSubmitClass, authSwitchClass } from '@/components/AuthLayout'
import { PasswordField } from '@/components/PasswordField'
import { Button } from '@/components/ui/button'

/** Emaildəki bərpa linki: /reset-password?token=... → yeni parol. */
export function ResetPasswordPage() {
  const { t } = useTranslation()
  const [params] = useSearchParams()
  const token = params.get('token') ?? ''
  const [done, setDone] = useState(false)

  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } =
    useForm<ResetPasswordForm>({ resolver: zodResolver(resetPasswordSchema(t)) })
  const { formError, clearFormError, handleServerError } = useServerErrors(setError, ['password'])

  const onSubmit = async (form: ResetPasswordForm) => {
    clearFormError()
    try {
      await authApi.resetPassword(token, form.password)
      setDone(true)
    } catch (error) {
      handleServerError(error)
    }
  }

  return (
    <AuthLayout title={t('auth.resetTitle')} subtitle={t('auth.resetSubtitle')}>
      {!token ? (
        <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{t('auth.linkInvalid')}</p>
      ) : done ? (
        <div className="flex flex-col gap-4">
          <div className="flex items-start gap-3 rounded-xl border border-border p-5">
            <CircleCheck className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden />
            <p role="status" className="text-sm">{t('auth.resetDone')}</p>
          </div>
          <Button asChild className={authSubmitClass}><Link to="/login">{t('auth.toLogin')}</Link></Button>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
          {formError && <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{formError}</p>}
          <PasswordField id="password" label={t('auth.newPassword')} autoComplete="new-password"
            error={errors.password?.message} {...register('password')} />
          <PasswordField id="confirm" label={t('auth.confirmPassword')} autoComplete="new-password"
            error={errors.confirm?.message} {...register('confirm')} />
          <Button type="submit" disabled={isSubmitting} className={authSubmitClass}>{t('auth.resetSubmit')}</Button>
        </form>
      )}
      {!done && (
        <p className={authSwitchClass}>
          <Link to="/forgot-password" className="font-medium text-brand hover:underline">{t('auth.requestNewLink')}</Link>
        </p>
      )}
    </AuthLayout>
  )
}

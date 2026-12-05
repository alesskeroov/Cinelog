import { zodResolver } from '@hookform/resolvers/zod'
import { MailCheck } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { authApi } from '@/api/auth'
import { emailSchema, type EmailForm } from '@/auth/schemas'
import { useServerErrors } from '@/auth/useServerErrors'
import { AuthLayout, authSubmitClass, authSwitchClass } from '@/components/AuthLayout'
import { FormField } from '@/components/FormField'
import { Button } from '@/components/ui/button'

/** "Şifrəni unutdum": emailə bərpa linki göndərir. Email qeydiyyatda olmasa da eyni cavab göstərilir. */
export function ForgotPasswordPage() {
  const { t } = useTranslation()
  const [sentTo, setSentTo] = useState<string | null>(null)

  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } =
    useForm<EmailForm>({ resolver: zodResolver(emailSchema(t)) })
  const { formError, clearFormError, handleServerError } = useServerErrors(setError, ['email'])

  const onSubmit = async (form: EmailForm) => {
    clearFormError()
    try {
      await authApi.forgotPassword(form.email)
      setSentTo(form.email)
    } catch (error) {
      handleServerError(error)
    }
  }

  return (
    <AuthLayout title={t('auth.forgotTitle')} subtitle={t('auth.forgotSubtitle')}>
      {sentTo ? (
        <div className="flex items-start gap-3 rounded-xl border border-border p-5">
          <MailCheck className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden />
          <p role="status" className="text-sm">{t('auth.forgotSent', { email: sentTo })}</p>
        </div>
      ) : (
        <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
          {formError && <p role="alert" className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{formError}</p>}
          <FormField id="email" type="email" label={t('auth.email')} autoComplete="email" error={errors.email?.message} {...register('email')} />
          <Button type="submit" disabled={isSubmitting} className={authSubmitClass}>{t('auth.forgotSubmit')}</Button>
        </form>
      )}
      <p className={authSwitchClass}>
        <Link to="/login" className="font-medium text-brand hover:underline">{t('auth.backToLogin')}</Link>
      </p>
    </AuthLayout>
  )
}

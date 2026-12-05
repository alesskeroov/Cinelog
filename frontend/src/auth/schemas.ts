import type { TFunction } from 'i18next'
import { z } from 'zod'

// Backend validatorları ilə eyni qaydalar (RegisterRequestValidator) — istifadəçi səhvi dərhal görür.
// Server yenə də yoxlayır; onun xətaları da sahələrin altında göstərilir.

export const loginSchema = (t: TFunction) => z.object({
  login: z.string().trim().min(1, t('auth.validation.loginRequired')),
  password: z.string().min(1, t('auth.validation.passwordRequired')),
  rememberMe: z.boolean(),
})

export const registerSchema = (t: TFunction) => z.object({
  userName: z.string().trim()
    .min(3, t('auth.validation.userNameLength'))
    .max(30, t('auth.validation.userNameLength'))
    .regex(/^[a-zA-Z0-9_.]+$/, t('auth.validation.userNameChars')),
  email: z.email(t('auth.validation.email')).trim(),
  password: z.string()
    .min(8, t('auth.validation.passwordMin'))
    .max(128, t('auth.validation.passwordMax'))
    .regex(/[a-zA-Z]/, t('auth.validation.passwordLetter'))
    .regex(/[0-9]/, t('auth.validation.passwordDigit')),
})

export const emailSchema = (t: TFunction) => z.object({
  email: z.email(t('auth.validation.email')).trim(),
})

export const resetPasswordSchema = (t: TFunction) => z.object({
  password: z.string()
    .min(8, t('auth.validation.passwordMin'))
    .max(128, t('auth.validation.passwordMax'))
    .regex(/[a-zA-Z]/, t('auth.validation.passwordLetter'))
    .regex(/[0-9]/, t('auth.validation.passwordDigit')),
  confirm: z.string(),
}).refine(v => v.password === v.confirm, { path: ['confirm'], message: t('auth.validation.passwordMismatch') })

export type EmailForm = z.infer<ReturnType<typeof emailSchema>>
export type ResetPasswordForm = z.infer<ReturnType<typeof resetPasswordSchema>>
export type LoginForm = z.infer<ReturnType<typeof loginSchema>>
export type RegisterForm = z.infer<ReturnType<typeof registerSchema>>

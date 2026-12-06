import type { TFunction } from 'i18next'

/** Backend-in ProblemDetails cavabı (RFC 9457). */
export type Problem = {
  title?: string
  detail?: string
  status?: number
  /** Maşın üçün xəta kodu (məs. "email_not_confirmed"). */
  code?: string
  errors?: Record<string, string[]>
  /** account_banned: admin yazdığı səbəb. */
  reason?: string
  /** account_banned: banın bitmə anı (ISO); null = daimi. */
  until?: string | null
}

/** HTTP xətası: status + backend-in izahı (varsa). */
export class ApiError extends Error {
  readonly status: number
  readonly problem: Problem | null

  constructor(status: number, problem: Problem | null) {
    super(problem?.detail ?? problem?.title ?? `HTTP ${status}`)
    this.name = 'ApiError'
    this.status = status
    this.problem = problem
  }
}

/** Validasiya xətaları: { userName: "İstifadəçi adı ..." } — hər sahə üçün ilk mesaj. */
export function fieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof ApiError) || !error.problem?.errors) return {}
  return Object.fromEntries(
    Object.entries(error.problem.errors)
      .filter(([, messages]) => messages.length > 0)
      .map(([field, messages]) => [field, messages[0]]),
  )
}

/** İstifadəçiyə göstəriləcək ümumi mesaj. */
export function errorMessage(error: unknown, t: TFunction): string {
  if (error instanceof ApiError) {
    if (error.status === 503) return t('errors.serviceUnavailable')
    if (error.status === 429) return t('errors.tooManyRequests')
    return error.problem?.detail ?? error.problem?.title ?? t('errors.unknown')
  }
  if (error instanceof TypeError) return t('errors.network')   // fetch şəbəkə xətası
  return t('errors.unknown')
}

/** Parol düzdür, amma hesab admin tərəfindən bloklanıb (403). */
export function isAccountBanned(error: unknown): error is ApiError {
  return error instanceof ApiError && error.status === 403 && error.problem?.code === 'account_banned'
}

/** Parol düzdür, amma email təsdiqlənməyib (403). */
export function isEmailNotConfirmed(error: unknown): boolean {
  return error instanceof ApiError && error.status === 403 && error.problem?.code === 'email_not_confirmed'
}

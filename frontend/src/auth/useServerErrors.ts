import { useState } from 'react'
import type { FieldValues, Path, UseFormSetError } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { errorMessage, fieldErrors } from '@/api/problem'

/**
 * Backend xətasını formaya köçürür: sahə xətaları (400) → sahənin altına,
 * qalanları (401, 409, 503...) → formanın üstündəki ümumi mesaja.
 */
export function useServerErrors<T extends FieldValues>(setError: UseFormSetError<T>, fields: Path<T>[]) {
  const { t } = useTranslation()
  const [formError, setFormError] = useState<string | null>(null)

  const handle = (error: unknown) => {
    const byField = fieldErrors(error)
    const matched = fields.filter(field => byField[field])
    matched.forEach(field => setError(field, { message: byField[field] }))
    setFormError(matched.length > 0 ? null : errorMessage(error, t))
  }

  return { formError, clearFormError: () => setFormError(null), handleServerError: handle }
}

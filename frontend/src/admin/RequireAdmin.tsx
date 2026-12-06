import type { ReactNode } from 'react'
import { Navigate } from 'react-router'
import { useAuth } from '@/auth/useAuth'

/** Yalnız görünüş üçündür: əsl qoruma backend-dədir ([Authorize(Roles = "Admin")]). */
export function RequireAdmin({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  if (user?.role !== 'Admin') return <Navigate to="/" replace />
  return children
}

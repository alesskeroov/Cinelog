import { createContext, useContext } from 'react'
import type { LoginRequest, RegisterRequest, UserDto } from '@/api/types'

export type AuthStatus = 'loading' | 'guest' | 'authenticated'

export type AuthState = {
  status: AuthStatus
  user: UserDto | null
  login(request: LoginRequest): Promise<void>
  register(request: RegisterRequest): Promise<void>
  logout(): Promise<void>
  /** /api/auth/me-dən təzə məlumat (məs. profil şəkli dəyişəndə). */
  refreshUser(): Promise<void>
}

export const AuthContext = createContext<AuthState | null>(null)

export function useAuth(): AuthState {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used inside <AuthProvider>')
  return context
}

import { createContext, useContext } from 'react'
import type { LoginRequest, RegisterRequest, UserDto } from '@/api/types'

export type AuthStatus = 'loading' | 'guest' | 'authenticated'

export type AuthState = {
  status: AuthStatus
  user: UserDto | null
  login(request: LoginRequest): Promise<void>
  /** 'pending' → email təsdiqi gözlənilir (daxil olmayıb); 'signedIn' → dərhal daxil oldu. */
  register(request: RegisterRequest): Promise<'pending' | 'signedIn'>
  /** Google ID tokeni ilə giriş; true → yeni hesab yaradıldı. */
  loginWithGoogle(idToken: string, rememberMe: boolean): Promise<boolean>
  /** Emaildəki linkin tokeni: təsdiqləyir və daxil edir. */
  confirmEmail(token: string): Promise<void>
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

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { authApi } from '@/api/auth'
import { onSessionExpired, refreshSession, setAccessToken } from '@/api/client'
import type { AuthResponse, LoginRequest, RegisterRequest, UserDto } from '@/api/types'
import { AuthContext, type AuthState, type AuthStatus } from './useAuth'

export function AuthProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation()
  const [status, setStatus] = useState<AuthStatus>('loading')
  const [user, setUser] = useState<UserDto | null>(null)

  const signIn = useCallback((session: AuthResponse) => {
    setAccessToken(session.accessToken)
    setUser(session.user)
    setStatus('authenticated')
  }, [])

  const signOut = useCallback(() => {
    setAccessToken(null)
    setUser(null)
    setStatus('guest')
  }, [])

  // Açılışda: refresh cookie varsa sessiyanı bərpa et
  useEffect(() => {
    let active = true
    void refreshSession().then(session => {
      if (!active) return
      if (session) signIn(session)
      else signOut()
    })
    return () => {
      active = false
    }
  }, [signIn, signOut])

  useEffect(() => onSessionExpired(signOut), [signOut])

  const value = useMemo<AuthState>(() => ({
    status,
    user,
    login: async (request: LoginRequest) => signIn(await authApi.login(request)),
    register: async (request: RegisterRequest) => signIn(await authApi.register(request)),
    logout: async () => {
      try {
        await authApi.logout()
      } finally {
        signOut()
      }
    },
  }), [status, user, signIn, signOut])

  if (status === 'loading') {
    return (
      <div role="status" aria-label={t('common.loading')} className="flex min-h-svh items-center justify-center">
        <span className="size-8 animate-spin rounded-full border-2 border-muted-foreground/30 border-t-brand" />
      </div>
    )
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

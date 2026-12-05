import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { authApi } from '@/api/auth'
import { apiFetch, onSessionExpired, refreshSession, setAccessToken } from '@/api/client'
import type { AuthResponse, LoginRequest, RegisterRequest, UserDto } from '@/api/types'
import { AuthContext, type AuthState, type AuthStatus } from './useAuth'

export function AuthProvider({ children }: { children: ReactNode }) {
  const { t } = useTranslation()
  const [status, setStatus] = useState<AuthStatus>('loading')
  const [user, setUser] = useState<UserDto | null>(null)
  const queryClient = useQueryClient()

  const signIn = useCallback((session: AuthResponse) => {
    setAccessToken(session.accessToken)
    setUser(session.user)
    setStatus('authenticated')
  }, [])

  const signOut = useCallback(() => {
    setAccessToken(null)
    setUser(null)
    setStatus('guest')
    // Əvvəlki istifadəçinin məlumatı (qeydləri, rəyləri) yaddaşda qalmasın:
    // eyni brauzerdə başqası daxil olsa, onları görməməlidir
    queryClient.clear()
  }, [queryClient])

  // Açılışda: refresh cookie varsa sessiyanı bərpa et
  useEffect(() => {
    let active = true
    refreshSession()
      .then(session => {
        if (!active) return
        if (session) signIn(session)
        else signOut()
      })
      .catch(() => {
        // Şəbəkə xətası (offline, server çatmır): sonsuz yüklənmə əvəzinə qonaq kimi davam et
        if (active) signOut()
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
    register: async (request: RegisterRequest) => {
      const result = await authApi.register(request)
      if ('accessToken' in result) {
        signIn(result)
        return 'signedIn' as const
      }
      return 'pending' as const
    },
    loginWithGoogle: async (idToken: string, rememberMe: boolean) => {
      const session = await authApi.google(idToken, rememberMe)
      signIn(session)
      return session.isNewUser === true
    },
    confirmEmail: async (token: string) => signIn(await authApi.confirmEmail(token)),
    refreshUser: async () => setUser(await apiFetch<UserDto>('/api/auth/me')),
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

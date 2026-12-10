import { apiFetch } from './client'
import type { AuthResponse, LoginRequest, RegisterPendingResponse, RegisterRequest } from './types'

export const authApi = {
  /** Email təsdiqi tələb olunursa RegisterPendingResponse (202), olunmursa dərhal sessiya (201). */
  register: (request: RegisterRequest) =>
    apiFetch<AuthResponse | RegisterPendingResponse>('/api/auth/register', { method: 'POST', json: request, auth: false }),
  login: (request: LoginRequest) =>
    apiFetch<AuthResponse>('/api/auth/login', { method: 'POST', json: request, auth: false }),
  google: (idToken: string, rememberMe: boolean) =>
    apiFetch<AuthResponse>('/api/auth/google', { method: 'POST', json: { idToken, rememberMe }, auth: false }),
  confirmEmail: (token: string) =>
    apiFetch<AuthResponse>('/api/auth/confirm-email', { method: 'POST', json: { token }, auth: false }),
  /** Yeni emaildəki link: email dəyişir (girişsiz də işləyir). */
  confirmEmailChange: (token: string) =>
    apiFetch<void>('/api/auth/confirm-email-change', { method: 'POST', json: { token }, auth: false }),
  resendConfirmation: (email: string) =>
    apiFetch<void>('/api/auth/resend-confirmation', { method: 'POST', json: { email }, auth: false }),
  forgotPassword: (email: string) =>
    apiFetch<void>('/api/auth/forgot-password', { method: 'POST', json: { email }, auth: false }),
  resetPassword: (token: string, password: string) =>
    apiFetch<void>('/api/auth/reset-password', { method: 'POST', json: { token, password }, auth: false }),
  logout: () => apiFetch<void>('/api/auth/logout', { method: 'POST' }),
}

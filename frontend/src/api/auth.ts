import { apiFetch } from './client'
import type { AuthResponse, LoginRequest, RegisterRequest } from './types'

export const authApi = {
  register: (request: RegisterRequest) =>
    apiFetch<AuthResponse>('/api/auth/register', { method: 'POST', json: request, auth: false }),
  login: (request: LoginRequest) =>
    apiFetch<AuthResponse>('/api/auth/login', { method: 'POST', json: request, auth: false }),
  logout: () => apiFetch<void>('/api/auth/logout', { method: 'POST' }),
}

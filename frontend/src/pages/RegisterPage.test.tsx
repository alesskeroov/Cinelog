import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { server } from '@/test/server'
import { renderApp, sessionResponse } from '@/test/render'

async function fill({ userName = 'aysel', email = 'aysel@test.az', password = 'Parol123' } = {}) {
  const user = userEvent.setup()
  if (userName) await user.type(await screen.findByLabelText('İstifadəçi adı'), userName)
  if (email) await user.type(screen.getByLabelText('Email'), email)
  if (password) await user.type(screen.getByLabelText('Parol'), password)
  await user.click(screen.getByRole('button', { name: 'Qeydiyyatdan keç' }))
}

describe('RegisterPage', () => {
  it('goes to onboarding after register', async () => {
    server.use(http.post('/api/auth/register', () => HttpResponse.json(sessionResponse(), { status: 201 })))
    renderApp('/register')

    await fill()

    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/onboarding'))
  })

  it('shows conflict message', async () => {
    server.use(http.post('/api/auth/register', () => HttpResponse.json(
      { status: 409, title: 'Konflikt.', detail: 'Bu istifadəçi adı artıq tutulub.' }, { status: 409 })))
    renderApp('/register')

    await fill()

    expect(await screen.findByText('Bu istifadəçi adı artıq tutulub.')).toBeInTheDocument()
  })

  it('shows server validation error under the field', async () => {
    server.use(http.post('/api/auth/register', () => HttpResponse.json(
      { status: 400, title: 'Məlumatlar düzgün deyil.', errors: { userName: ['Serverdən gələn xəta.'] } }, { status: 400 })))
    renderApp('/register')

    await fill()

    const field = screen.getByLabelText('İstifadəçi adı')
    expect(await screen.findByText('Serverdən gələn xəta.')).toBeInTheDocument()
    expect(field).toHaveAttribute('aria-invalid', 'true')
  })

  it('validates on the client without sending a request', async () => {
    let requests = 0
    server.use(http.post('/api/auth/register', () => { requests++; return HttpResponse.json({}) }))
    renderApp('/register')

    await fill({ password: '' })

    expect(await screen.findByText('Parol ən azı 8 simvol olmalıdır.')).toBeInTheDocument()
    expect(requests).toBe(0)
  })
})

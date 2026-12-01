import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { server } from '@/test/server'
import { renderApp, sessionResponse } from '@/test/render'

async function submit(login = 'aysel', password = 'Parol123') {
  const user = userEvent.setup()
  await user.type(await screen.findByLabelText('Email və ya istifadəçi adı'), login)
  await user.type(screen.getByLabelText('Parol'), password)
  await user.click(screen.getByRole('button', { name: 'Daxil ol' }))
}

describe('LoginPage', () => {
  it('shows backend error on wrong credentials', async () => {
    server.use(http.post('/api/auth/login', () => HttpResponse.json(
      { status: 401, title: 'İcazə yoxdur.', detail: 'Email/istifadəçi adı və ya parol səhvdir.' }, { status: 401 })))
    renderApp('/login')

    await submit()

    expect(await screen.findByText('Email/istifadəçi adı və ya parol səhvdir.')).toBeInTheDocument()
  })

  it('returns to next path after login', async () => {
    server.use(http.post('/api/auth/login', () => HttpResponse.json(sessionResponse())))
    renderApp('/login?next=%2Ftitles%2Fabc')

    await submit()

    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/titles/abc'))
  })

  it('ignores external next path', async () => {
    server.use(http.post('/api/auth/login', () => HttpResponse.json(sessionResponse())))
    renderApp('/login?next=%2F%2Fevil.com')

    await submit()

    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent(/^\/$/))
  })

  it('redirects guests from protected pages to login with next', async () => {
    renderApp('/messages')

    await waitFor(() => expect(screen.getByTestId('location')).toHaveTextContent('/login?next=%2Fmessages'))
  })
})

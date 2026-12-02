import { screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { renderApp } from '@/test/render'

describe('AppShell', () => {
  it('shows navigation with active link and TMDB attribution', async () => {
    renderApp('/messages', { loggedIn: true })

    const nav = await screen.findByRole('navigation', { name: 'Əsas menyu' })
    for (const name of ['Lent', 'Kəşf', 'Axtarış', 'Siyahılar', 'Mesajlar'])
      expect(within(nav).getByRole('link', { name })).toBeInTheDocument()
    expect(within(nav).getByRole('link', { name: 'Mesajlar' })).toHaveAttribute('aria-current', 'page')
    expect(within(nav).getByRole('button', { name: 'Bildirişlər' })).toBeInTheDocument()
    expect(screen.getAllByText('Bu məhsul TMDB API-dən istifadə edir, lakin TMDB tərəfindən təsdiqlənməyib.').length)
      .toBeGreaterThan(0)
  })
})

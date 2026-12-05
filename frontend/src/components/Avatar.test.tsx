import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Avatar } from './Avatar'

describe('Avatar', () => {
  it('shows the uploaded image', () => {
    render(<Avatar name="Aysel" src="/uploads/avatars/a.webp" />)
    expect(screen.getByRole('img', { name: 'Aysel' })).toHaveAttribute('src', '/uploads/avatars/a.webp')
  })

  it('falls back to the silhouette placeholder', () => {
    const { container } = render(<Avatar name="aysel" />)
    expect(container.querySelector('img')).toBeNull()
    expect(screen.getByTestId('avatar-placeholder')).toBeInTheDocument()
  })
})

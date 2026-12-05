import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { AboutSection } from './AboutSection'

describe('AboutSection', () => {
  it('hides empty links and shows filled ones', () => {
    const { rerender } = render(<AboutSection links={{ github: '', contact: '' }} />)
    expect(screen.queryByRole('link', { name: 'GitHub' })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'Yaz mənə' })).not.toBeInTheDocument()

    rerender(<AboutSection links={{ github: 'https://github.com/x', contact: 'mailto:a@b.c' }} />)
    expect(screen.getByRole('link', { name: 'GitHub' })).toHaveAttribute('href', 'https://github.com/x')
    expect(screen.getByRole('link', { name: 'Yaz mənə' })).toHaveAttribute('href', 'mailto:a@b.c')
  })
})

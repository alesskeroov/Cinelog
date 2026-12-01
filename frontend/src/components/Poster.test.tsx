import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Poster } from './Poster'

describe('Poster', () => {
  it('shows image with alt text', () => {
    render(<Poster path="/n.jpg" name="Naruto" />)
    expect(screen.getByRole('img', { name: 'Naruto' })).toHaveAttribute('src', 'https://image.tmdb.org/t/p/w342/n.jpg')
  })

  it('keeps long names from breaking layout', () => {
    const long = 'A'.repeat(300)
    render(<Poster path={null} name={long} />)
    expect(screen.getByRole('img', { name: long })).toHaveClass('size-full')
  })

  it('shows initial placeholder when there is no poster', () => {
    const { container } = render(<Poster path={null} name="naruto" />)
    expect(container.querySelector('img')).toBeNull()                  // şəkil yüklənmir
    expect(screen.getByText('N')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: 'naruto' })).toBeInTheDocument()   // ekran oxuyucu adı eşidir
  })
})

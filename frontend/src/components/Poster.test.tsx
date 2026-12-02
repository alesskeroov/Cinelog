import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { Poster, paletteIndex } from './Poster'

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

  it('shows name and year placeholder when there is no poster', () => {
    const { container } = render(<Poster path={null} name="Night shift" year={2024} mediaType="TvShow" />)
    expect(container.querySelector('img')).toBeNull()                  // şəkil yüklənmir
    expect(container.querySelector('[data-title="Night shift"]')).not.toBeNull()   // ad CSS ilə çəkilir
    expect(container.querySelector('[data-year="2024"]')).not.toBeNull()
    expect(screen.queryByText('Night shift')).toBeNull()               // DOM-da təkrar mətn yoxdur
    expect(screen.getByRole('img', { name: 'Night shift' })).toBeInTheDocument()   // ekran oxuyucu adı eşidir
  })

  it('falls back to placeholder when the image fails to load', () => {
    const { container } = render(<Poster path="/broken.jpg" name="Naruto" />)
    fireEvent.error(container.querySelector('img')!)
    expect(container.querySelector('img')).toBeNull()
    expect(screen.getByRole('img', { name: 'Naruto' })).toBeInTheDocument()
  })

  it('picks the same color for the same name', () => {
    expect(paletteIndex('Night shift')).toBe(paletteIndex('Night shift'))
    const indexes = new Set(['Inception', 'Naruto', 'Night shift', 'Dune', 'Up', 'Heat'].map(paletteIndex))
    expect(indexes.size).toBeGreaterThan(1)                           // hamısı eyni rəngə düşmür
  })
})

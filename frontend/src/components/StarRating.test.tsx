import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useState } from 'react'
import { describe, expect, it, vi } from 'vitest'
import { StarRating } from './StarRating'

function Controlled({ initial = null as number | null, onChange = vi.fn() }) {
  const [value, setValue] = useState(initial)
  return <StarRating value={value} onChange={v => { setValue(v); onChange(v) }} />
}

describe('StarRating', () => {
  it('left half of 4th star gives 3.5', async () => {
    const onChange = vi.fn()
    render(<Controlled onChange={onChange} />)

    await userEvent.setup().click(screen.getByRole('button', { name: '3.5 ulduz' }))

    expect(onChange).toHaveBeenCalledWith(3.5)
    expect(screen.getByRole('slider')).toHaveAttribute('aria-valuenow', '3.5')
  })

  it('clicking the same value clears it', async () => {
    const onChange = vi.fn()
    render(<Controlled initial={4} onChange={onChange} />)

    await userEvent.setup().click(screen.getByRole('button', { name: '4 ulduz' }))

    expect(onChange).toHaveBeenLastCalledWith(null)
  })

  it('supports keyboard', async () => {
    const onChange = vi.fn()
    render(<Controlled initial={3.5} onChange={onChange} />)
    const user = userEvent.setup()
    screen.getByRole('slider').focus()

    await user.keyboard('{ArrowRight}')
    expect(onChange).toHaveBeenLastCalledWith(4)
    await user.keyboard('{ArrowLeft}{ArrowLeft}')
    expect(onChange).toHaveBeenLastCalledWith(3)
    await user.keyboard('{End}')
    expect(onChange).toHaveBeenLastCalledWith(5)
    await user.keyboard('{Home}')
    expect(onChange).toHaveBeenLastCalledWith(null)
    await user.keyboard('{ArrowRight}')
    expect(onChange).toHaveBeenLastCalledWith(0.5)
  })
})

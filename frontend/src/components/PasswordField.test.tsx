import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
import { PasswordField } from './PasswordField'

describe('PasswordField', () => {
  it('shows and hides the password with the eye button', async () => {
    render(<PasswordField id="password" label="Parol" />)
    const input = screen.getByLabelText('Parol')
    expect(input).toHaveAttribute('type', 'password')
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    await userEvent.type(input, 'abc')
    await userEvent.click(screen.getByRole('button', { name: 'Parolu göstər' }))
    expect(input).toHaveAttribute('type', 'text')
    await userEvent.click(screen.getByRole('button', { name: 'Parolu gizlət' }))
    expect(input).toHaveAttribute('type', 'password')
  })
})

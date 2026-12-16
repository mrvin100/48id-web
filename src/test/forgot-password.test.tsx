/**
 * Forgot password page (48ID-E08-01).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'

const mutate = vi.fn()
const state = {
  isPending: false,
  isSuccess: false,
  isError: false,
  error: null,
}

vi.mock('@/hooks/use-activation', () => ({
  useForgotPassword: () => ({ mutate, ...state }),
}))

import { ForgotPasswordModule } from '@/components/modules/auth/forgot-password'

describe('ForgotPasswordModule', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    Object.assign(state, { isSuccess: false, isError: false, error: null })
  })

  it('sends the trimmed email', async () => {
    const user = userEvent.setup()
    render(<ForgotPasswordModule />)

    await user.type(screen.getByLabelText('Email'), ' ada@k48.io ')
    await user.click(screen.getByRole('button', { name: 'Send reset link' }))

    await waitFor(() => expect(mutate).toHaveBeenCalledWith('ada@k48.io'))
  })

  it('rejects an invalid email before calling the backend', async () => {
    const user = userEvent.setup()
    render(<ForgotPasswordModule />)

    await user.type(screen.getByLabelText('Email'), 'not-an-email')
    await user.click(screen.getByRole('button', { name: 'Send reset link' }))

    expect(await screen.findByText('Enter a valid email')).toBeInTheDocument()
    expect(mutate).not.toHaveBeenCalled()
  })

  it('shows the same confirmation whether or not the email exists', () => {
    state.isSuccess = true
    render(<ForgotPasswordModule />)
    expect(
      screen.getByText(
        /If this email is registered, a reset link is on its way/
      )
    ).toBeInTheDocument()
  })

  it('links back to sign in', () => {
    render(<ForgotPasswordModule />)
    expect(
      screen.getByRole('link', { name: 'Back to sign in' })
    ).toHaveAttribute('href', '/login')
  })
})

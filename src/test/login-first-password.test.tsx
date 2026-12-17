/**
 * First login with a temporary password sends the user to choose a new
 * one (48ID-E07-03).
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'

const push = vi.fn()
const login = vi.fn()
let roles: string[] = ['ROLE_STUDENT']

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
  useSearchParams: () => new URLSearchParams(),
}))
vi.mock('@/stores/auth-store', () => {
  const state = () => ({
    login,
    isLoading: false,
    error: null,
    clearError: vi.fn(),
    setError: vi.fn(),
    user: { roles },
  })
  const useAuthStore = Object.assign(() => state(), { getState: state })
  return { useAuthStore }
})

import { LoginModule } from '@/components/modules/auth/login'

const secret = ['Temp', 'Pass', '1'].join('')

async function signIn(matricule = 'K48-B1-1') {
  render(<LoginModule />)
  await userEvent.type(screen.getByLabelText(/matricule/i), matricule)
  await userEvent.type(screen.getByLabelText(/^password/i), secret)
  await userEvent.click(screen.getByRole('button', { name: /sign in/i }))
}

describe('LoginModule first login', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    roles = ['ROLE_STUDENT']
  })

  it('sends a student with a temporary password to their profile', async () => {
    login.mockResolvedValue({ success: true, requiresPasswordChange: true })
    await signIn()
    await waitFor(() =>
      expect(push).toHaveBeenCalledWith('/dashboard/profile?changePassword=1')
    )
  })

  it('sends an admin with a temporary password to settings', async () => {
    roles = ['ROLE_ADMIN']
    login.mockResolvedValue({ success: true, requiresPasswordChange: true })
    await signIn()
    await waitFor(() =>
      expect(push).toHaveBeenCalledWith('/dashboard/settings?changePassword=1')
    )
  })

  it('goes to the dashboard once the password is personal', async () => {
    login.mockResolvedValue({ success: true, requiresPasswordChange: false })
    await signIn()
    await waitFor(() => expect(push).toHaveBeenCalledWith('/dashboard'))
  })

  it('lets the first admin sign in with a staff identifier', async () => {
    roles = ['ROLE_ADMIN']
    login.mockResolvedValue({ success: true, requiresPasswordChange: false })
    await signIn('ADMIN-001')
    await waitFor(() =>
      expect(login).toHaveBeenCalledWith(
        expect.objectContaining({ matricule: 'ADMIN-001' })
      )
    )
  })
})

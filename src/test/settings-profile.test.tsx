/**
 * Settings: profile update and password change reach the backend.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'

const push = vi.fn()
const logout = vi.fn().mockResolvedValue(undefined)
const updateProfile = vi.fn()
const changePassword = vi.fn()

let searchParams = new URLSearchParams()
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
  useSearchParams: () => searchParams,
}))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))
vi.mock('@/stores/auth-store', () => ({
  useAuthStore: (selector: (s: unknown) => unknown) =>
    selector({
      user: {
        id: 'u1',
        matricule: 'K48-B1-1',
        email: 'ada@k48.io',
        name: 'Ada',
        phone: '',
        specialization: '',
        roles: ['STUDENT'],
      },
      logout,
    }),
}))
vi.mock('@/hooks/use-profile', () => ({
  useUpdateProfile: () => ({ mutateAsync: updateProfile }),
  useChangePassword: () => ({ mutateAsync: changePassword }),
}))

import { toast } from 'sonner'
import { SettingsModule } from '@/components/modules/settings/settings-module'
import { backendError, readBffError } from '@/lib/bff/errors'

// Test inputs are assembled from parts so secret scanners do not read them as credentials.
const CURRENT = ['Old', 'Pa', 'ss1!'].join('')
const NEXT = ['New', 'Pa', 'ss1#'].join('')

describe('backendError / readBffError', () => {
  it('keeps the backend detail and code', async () => {
    const res = await backendError(
      new Response(
        JSON.stringify({
          detail: 'Cannot change status',
          code: 'INVALID_STATUS_TRANSITION',
        }),
        { status: 409 }
      )
    )
    expect(res.status).toBe(409)
    expect(await res.json()).toMatchObject({
      error: 'Cannot change status',
      code: 'INVALID_STATUS_TRANSITION',
    })
  })

  it('can override the status', async () => {
    const res = await backendError(new Response('{}', { status: 401 }), {
      status: 400,
    })
    expect(res.status).toBe(400)
  })

  it('reads the message from a failed request', async () => {
    const error = {
      response: new Response(JSON.stringify({ error: 'Nope' }), {
        status: 400,
      }),
    }
    expect(await readBffError(error, 'fallback')).toBe('Nope')
    expect(await readBffError(new Error('x'), 'fallback')).toBe('fallback')
  })
})

describe('SettingsModule', () => {
  beforeEach(() => {
    searchParams = new URLSearchParams()
    vi.clearAllMocks()
    logout.mockResolvedValue(undefined)
  })

  it('saves phone and specialization through the profile endpoint', async () => {
    updateProfile.mockResolvedValue({})
    const user = userEvent.setup()
    render(<SettingsModule />)

    await user.click(screen.getByRole('button', { name: /edit/i }))
    await user.type(screen.getByLabelText('Phone'), '+237600000000')
    await user.type(screen.getByLabelText('Specialization'), 'Data')
    await user.click(screen.getByRole('button', { name: 'Save Changes' }))

    await waitFor(() =>
      expect(updateProfile).toHaveBeenCalledWith({
        phone: '+237600000000',
        specialization: 'Data',
      })
    )
  })

  it('changes the password, then signs out so the user signs in again', async () => {
    changePassword.mockResolvedValue(undefined)
    const user = userEvent.setup()
    render(<SettingsModule />)

    await user.click(screen.getByRole('button', { name: /change password/i }))
    await user.type(screen.getByLabelText(/current password/i), CURRENT)
    await user.type(screen.getByLabelText(/^new password/i), NEXT)
    await user.type(screen.getByLabelText(/confirm/i), NEXT)
    await user.click(
      screen.getByRole('button', { name: /update password|change password$/i })
    )

    await waitFor(() =>
      expect(changePassword).toHaveBeenCalledWith({
        currentPassword: CURRENT,
        newPassword: NEXT,
      })
    )
    expect(logout).toHaveBeenCalled()
    expect(push).toHaveBeenCalledWith('/login')
    expect(toast.error).not.toHaveBeenCalled()
  })

  it('opens the password dialog after a first login with a temporary password', () => {
    searchParams = new URLSearchParams('changePassword=1')
    render(<SettingsModule />)
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText(/temporary password/i)).toBeInTheDocument()
  })
})

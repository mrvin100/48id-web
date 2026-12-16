/**
 * Admin user actions: unlock and role change.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'

const changeRole = vi.fn().mockResolvedValue({})
const unlock = vi.fn().mockResolvedValue(undefined)
const idle = { mutateAsync: vi.fn(), isPending: false }

vi.mock('@/hooks/use-users', () => ({
  useForcePasswordReset: () => idle,
  useChangeUserStatus: () => idle,
  useChangeUserRole: () => ({ mutateAsync: changeRole, isPending: false }),
  useUnlockUser: () => ({ mutateAsync: unlock, isPending: false }),
}))
vi.mock('@/stores/auth-store', () => ({
  useAuthStore: (selector: (s: unknown) => unknown) =>
    selector({ user: { id: 'admin-1' } }),
}))
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

import { UserActionMenu } from '@/components/modules/users/user-action-menu'
import type { User } from '@/types/auth.types'

const student: User = {
  id: 'u1',
  matricule: 'K48-B1-1',
  email: 'ada@k48.io',
  name: 'Ada',
  status: 'ACTIVE',
  roles: ['ROLE_STUDENT'],
  profileCompleted: false,
  createdAt: '',
  updatedAt: '',
}

async function openMenu() {
  const user = userEvent.setup()
  await user.click(screen.getByRole('button', { name: 'Open menu' }))
  return user
}

describe('UserActionMenu', () => {
  beforeEach(() => vi.clearAllMocks())

  it('promotes a student to admin after confirmation', async () => {
    render(<UserActionMenu user={student} />)
    const user = await openMenu()
    await user.click(
      await screen.findByRole('menuitem', { name: 'Make admin' })
    )
    await user.click(await screen.findByRole('button', { name: 'Make admin' }))

    await waitFor(() =>
      expect(changeRole).toHaveBeenCalledWith({
        id: 'u1',
        data: { role: 'ADMIN' },
      })
    )
  })

  it('unlocks an account after confirmation', async () => {
    render(<UserActionMenu user={student} />)
    const user = await openMenu()
    await user.click(
      await screen.findByRole('menuitem', {
        name: 'Unlock after failed logins',
      })
    )
    await user.click(await screen.findByRole('button', { name: 'Unlock' }))

    await waitFor(() => expect(unlock).toHaveBeenCalledWith('u1'))
  })

  it('hides the role change on the admin’s own row and for suspended students', async () => {
    const { unmount } = render(
      <UserActionMenu
        user={{ ...student, id: 'admin-1', roles: ['ROLE_ADMIN'] }}
      />
    )
    await openMenu()
    expect(screen.queryByRole('menuitem', { name: /Make/ })).toBeNull()
    unmount()

    render(<UserActionMenu user={{ ...student, status: 'SUSPENDED' }} />)
    await openMenu()
    expect(screen.queryByRole('menuitem', { name: 'Make admin' })).toBeNull()
  })
})

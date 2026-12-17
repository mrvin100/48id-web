/**
 * Admin users list: paged and filtered by the backend (48ID-E05-01).
 * Before, only the first 20 users were ever loaded.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'

const useUserManagement = vi.fn()

vi.mock('@/hooks/use-users', () => ({
  useUserManagement: (filters: unknown) => useUserManagement(filters),
}))
vi.mock('@/components/modules/users/user-detail-sheet', () => ({
  UserDetailSheet: () => null,
}))
vi.mock('@/components/modules/users/user-action-menu', () => ({
  UserActionMenu: () => null,
}))
vi.mock('@/components/modules/users/add-user-dialog', () => ({
  AddUserDialog: () => null,
}))

import { UsersModule } from '@/components/modules/users/users'

const user = (n: number, status = 'ACTIVE') => ({
  id: `u${n}`,
  matricule: `K48-B1-${n}`,
  email: `s${n}@k48.io`,
  name: `Student ${n}`,
  status,
  roles: ['ROLE_STUDENT'],
  profileCompleted: true,
  createdAt: '2026-12-01T00:00:00Z',
  updatedAt: '2026-12-01T00:00:00Z',
})

describe('UsersModule paging', () => {
  beforeEach(() => {
    useUserManagement.mockReset()
    useUserManagement.mockReturnValue({
      users: [user(1), user(2, 'PENDING_ACTIVATION')],
      totalUsers: 45,
      totalPages: 3,
      isLoading: false,
      isError: false,
      error: null,
    })
  })

  it('asks the backend for the first page and shows the page count', () => {
    render(<UsersModule />)
    expect(useUserManagement).toHaveBeenLastCalledWith(
      expect.objectContaining({ page: 0, size: 20 })
    )
    expect(screen.getByText('Page 1 of 3')).toBeInTheDocument()
    expect(screen.getByText(/45 total users/)).toBeInTheDocument()
  })

  it('loads the next page from the backend', async () => {
    render(<UsersModule />)
    await userEvent.click(screen.getByRole('button', { name: /next page/i }))
    await waitFor(() =>
      expect(useUserManagement).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 1 })
      )
    )
  })

  it('sends the batch filter to the backend and goes back to page 1', async () => {
    render(<UsersModule />)
    await userEvent.click(screen.getByRole('button', { name: /next page/i }))
    await userEvent.type(screen.getByLabelText('Filter by batch'), '3')
    await waitFor(() =>
      expect(useUserManagement).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 0, batch: '3' })
      )
    )
  })

  it('searches every user through the backend, not just the page', async () => {
    render(<UsersModule />)
    await userEvent.type(screen.getByLabelText('Search users'), 'lovelace')
    await waitFor(() =>
      expect(useUserManagement).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 0, search: 'lovelace' })
      )
    )
  })

  it('labels pending activation accounts as pending', () => {
    render(<UsersModule />)
    expect(screen.getByText('PENDING')).toBeInTheDocument()
  })
})

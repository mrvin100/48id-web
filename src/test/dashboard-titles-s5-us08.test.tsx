/**
 * S5-US-08 — Role-consistent dashboard page titles
 * Verifies the title map and that the operator dashboard renders its role title.
 */
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { DASHBOARD_TITLES, getDashboardTitle } from '@/lib/role-utils'
import { UserRole } from '@/types/auth.types'

vi.mock('@/hooks/use-operator', () => ({
  useOperatorUsers: vi.fn(() => ({ data: undefined, isLoading: false })),
  useOperatorTraffic: vi.fn(() => ({ data: undefined, isLoading: false })),
}))

import { OperatorDashboardModule } from '@/components/modules/dashboard'

describe('S5-US-08 — dashboard titles per role', () => {
  it.each([
    [UserRole.ADMIN, 'Admin Dashboard'],
    [UserRole.STUDENT, 'Student Dashboard'],
    [UserRole.OPERATOR, 'Operator Dashboard'],
  ])('returns the expected title for %s', (role, expected) => {
    expect(getDashboardTitle(role)).toBe(expected)
  })

  it('defines a title for every role', () => {
    for (const role of Object.values(UserRole)) {
      expect(DASHBOARD_TITLES[role]).toBeTruthy()
    }
  })

  it('renders "Operator Dashboard" on the operator dashboard', () => {
    render(<OperatorDashboardModule accountId="acc-1" />)
    expect(
      screen.getByRole('heading', { name: 'Operator Dashboard' })
    ).toBeInTheDocument()
  })
})

/**
 * S5-US-09 — Operator account switcher in the header
 * The switcher lists the student's active operator accounts, stores the selected
 * account in the operator store and scopes navigation with accountId.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'

const push = vi.fn()
const nav = { pathname: '/dashboard', search: '' }

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push }),
  usePathname: () => nav.pathname,
  useSearchParams: () => new URLSearchParams(nav.search),
}))

const authState = {
  user: { roles: ['ROLE_STUDENT', 'ROLE_OPERATOR'] as string[] },
  refreshUser: vi.fn(async () => {}),
}
vi.mock('@/stores/auth-store', () => ({
  useAuthStore: (selector: (state: typeof authState) => unknown) =>
    selector(authState),
}))

vi.mock('@/hooks/use-operator', () => ({ useOperatorAccounts: vi.fn() }))

import { useOperatorAccounts } from '@/hooks/use-operator'
import { useOperatorContext } from '@/stores/operator-store'
import { OperatorAccountSwitcher } from '@/components/modules/operator'

const accounts = [
  {
    id: 'acc-1',
    name: '48Hub Platform',
    createdAt: '2026-01-01T00:00:00Z',
    memberRole: 'OWNER',
    memberStatus: 'ACTIVE',
  },
  {
    id: 'acc-2',
    name: 'LP48',
    createdAt: '2026-01-01T00:00:00Z',
    memberRole: 'COLLABORATOR',
    memberStatus: 'ACTIVE',
  },
  {
    id: 'acc-3',
    name: 'Pending Invite',
    createdAt: '2026-01-01T00:00:00Z',
    memberRole: 'COLLABORATOR',
    memberStatus: 'PENDING',
  },
]

function mockAccounts(data: unknown[]) {
  vi.mocked(useOperatorAccounts).mockReturnValue({
    data,
  } as unknown as ReturnType<typeof useOperatorAccounts>)
}

beforeEach(() => {
  push.mockClear()
  authState.refreshUser.mockClear()
  authState.user.roles = ['ROLE_STUDENT', 'ROLE_OPERATOR']
  nav.pathname = '/dashboard'
  nav.search = ''
  useOperatorContext.getState().clearOperator()
  mockAccounts(accounts)
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(null, { status: 200 }))
  )
})

describe('S5-US-09 — OperatorAccountSwitcher', () => {
  it('shows the student view by default and lists only active accounts', async () => {
    const user = userEvent.setup()
    render(<OperatorAccountSwitcher />)

    await user.click(screen.getByRole('button', { name: /switch account/i }))

    expect(
      screen.getByRole('menuitem', { name: /student view/i })
    ).toBeInTheDocument()
    expect(
      screen.getByRole('menuitem', { name: /48Hub Platform/ })
    ).toBeInTheDocument()
    expect(screen.getByRole('menuitem', { name: /LP48/ })).toBeInTheDocument()
    expect(screen.queryByText('Pending Invite')).not.toBeInTheDocument()
  })

  it('stores the selected account, refreshes the token and opens its dashboard', async () => {
    const user = userEvent.setup()
    render(<OperatorAccountSwitcher />)

    await user.click(screen.getByRole('button', { name: /switch account/i }))
    await user.click(screen.getByRole('menuitem', { name: /LP48/ }))

    await waitFor(() => expect(push).toHaveBeenCalledWith('/dashboard'))
    expect(fetch).toHaveBeenCalledWith('/api/auth/refresh', { method: 'POST' })
    expect(authState.refreshUser).toHaveBeenCalled()
    expect(useOperatorContext.getState().selectedOperator).toEqual({
      id: 'acc-2',
      name: 'LP48',
      role: 'COLLABORATOR',
    })
    expect(useOperatorContext.getState().isOperatorMode).toBe(true)
  })

  it('keeps the current operator page and swaps accountId', async () => {
    nav.pathname = '/dashboard/audit'
    nav.search = 'accountId=acc-1&page=2'
    useOperatorContext
      .getState()
      .selectOperator({ id: 'acc-1', name: '48Hub Platform', role: 'OWN' })
    const user = userEvent.setup()
    render(<OperatorAccountSwitcher />)

    expect(
      screen.getByRole('button', { name: /current: 48Hub Platform/ })
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /switch account/i }))
    await user.click(screen.getByRole('menuitem', { name: /LP48/ }))

    await waitFor(() =>
      expect(push).toHaveBeenCalledWith(
        '/dashboard/audit?accountId=acc-2&page=2'
      )
    )
  })

  it('returns to the student view', async () => {
    useOperatorContext
      .getState()
      .selectOperator({ id: 'acc-1', name: '48Hub Platform', role: 'OWN' })
    const user = userEvent.setup()
    render(<OperatorAccountSwitcher />)

    await user.click(screen.getByRole('button', { name: /switch account/i }))
    await user.click(screen.getByRole('menuitem', { name: /student view/i }))

    expect(useOperatorContext.getState().isOperatorMode).toBe(false)
    expect(push).toHaveBeenCalledWith('/dashboard')
  })

  it('renders nothing for an admin', () => {
    authState.user.roles = ['ROLE_ADMIN']
    const { container } = render(<OperatorAccountSwitcher />)
    expect(container).toBeEmptyDOMElement()
  })

  it('renders nothing when the student has no active account', () => {
    mockAccounts([accounts[2]])
    const { container } = render(<OperatorAccountSwitcher />)
    expect(container).toBeEmptyDOMElement()
  })
})

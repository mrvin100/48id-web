import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import React from 'react'

vi.mock('@/hooks/use-operator', () => ({
  useSignInApps: vi.fn(),
  useCreateSignInApp: vi.fn(),
  useUpdateSignInApp: vi.fn(),
  useRotateSignInAppSecret: vi.fn(),
  useSetSignInAppEnabled: vi.fn(),
  useDeleteSignInApp: vi.fn(),
}))

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }))

import * as operatorHooks from '@/hooks/use-operator'
import {
  SignInAppsPanel,
  parseUriList,
  redirectUriProblem,
} from '@/components/modules/operator/sign-in-apps-panel'
import { getNavigationForStudent } from '@/lib/navigation'

const app = {
  id: '6b1f8a52-0c1d-4c1e-9d6b-1f2a3b4c5d6e',
  name: 'Robotics Club',
  clientId: 'op_9bdc576e84a0c54e6f227abe',
  redirectUris: ['https://club.example/callback'],
  postLogoutRedirectUris: [],
  enabled: true,
  createdAt: '2026-12-18T09:00:00Z',
  updatedAt: '2026-12-18T09:00:00Z',
  secretRotatedAt: null,
}

const createMutate = vi.fn()

function mockHooks(apps: (typeof app)[] = []) {
  vi.mocked(operatorHooks.useSignInApps).mockReturnValue({
    data: apps,
    isLoading: false,
    error: null,
  } as unknown as ReturnType<typeof operatorHooks.useSignInApps>)
  vi.mocked(operatorHooks.useCreateSignInApp).mockReturnValue({
    mutateAsync: createMutate,
    isPending: false,
  } as unknown as ReturnType<typeof operatorHooks.useCreateSignInApp>)
  for (const hook of [
    operatorHooks.useUpdateSignInApp,
    operatorHooks.useRotateSignInAppSecret,
    operatorHooks.useSetSignInAppEnabled,
    operatorHooks.useDeleteSignInApp,
  ]) {
    vi.mocked(hook).mockReturnValue({
      mutateAsync: vi.fn(),
      isPending: false,
    } as never)
  }
}

describe('sign-in app helpers', () => {
  it('reads one URL per line and drops blanks and repeats', () => {
    expect(
      parseUriList(
        ' https://a.example/cb \n\nhttps://a.example/cb\nhttp://localhost:3000/cb'
      )
    ).toEqual(['https://a.example/cb', 'http://localhost:3000/cb'])
  })

  it('accepts https and localhost http only', () => {
    expect(redirectUriProblem('https://a.example/cb')).toBeNull()
    expect(redirectUriProblem('http://localhost:3000/cb')).toBeNull()
    expect(redirectUriProblem('http://127.0.0.1:8080/cb')).toBeNull()
    expect(redirectUriProblem('http://a.example/cb')).toMatch(/https/)
    expect(redirectUriProblem('https://a.example/cb#x')).toMatch(/#/)
    expect(redirectUriProblem('a.example/cb')).toMatch(/full URL/)
  })
})

describe('SignInAppsPanel', () => {
  beforeEach(() => {
    createMutate.mockReset()
  })

  it('shows the client ID but never a secret for a saved app', () => {
    mockHooks([app])
    render(<SignInAppsPanel accountId="acc" isOwner />)

    expect(screen.getByText('Robotics Club')).toBeInTheDocument()
    expect(screen.getByText(app.clientId)).toBeInTheDocument()
    expect(
      screen.getByText('https://club.example/callback')
    ).toBeInTheDocument()
    expect(screen.queryByText(/won't be shown again/)).not.toBeInTheDocument()
  })

  it('hides the owner actions from a collaborator', () => {
    mockHooks([app])
    render(<SignInAppsPanel accountId="acc" isOwner={false} />)

    expect(
      screen.queryByRole('button', { name: 'Add app' })
    ).not.toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Delete' })
    ).not.toBeInTheDocument()
  })

  it('stops offering new apps at the limit', () => {
    mockHooks(
      Array.from({ length: 5 }, (_, i) => ({
        ...app,
        id: `${app.id.slice(0, -1)}${i}`,
        name: `App ${i}`,
      }))
    )
    render(<SignInAppsPanel accountId="acc" isOwner />)

    expect(
      screen.queryByRole('button', { name: 'Add app' })
    ).not.toBeInTheDocument()
    expect(screen.getByText(/up to 5 sign-in apps/)).toBeInTheDocument()
  })

  it('refuses an http callback before calling 48ID', async () => {
    mockHooks()
    const user = userEvent.setup()
    render(<SignInAppsPanel accountId="acc" isOwner />)

    await user.click(screen.getByRole('button', { name: 'Add app' }))
    await user.type(screen.getByLabelText('App name'), 'Club')
    await user.type(
      screen.getByLabelText(/Callback URLs/),
      'http://club.example/cb'
    )
    await user.click(screen.getByRole('button', { name: 'Add app' }))

    expect(await screen.findByRole('alert')).toHaveTextContent(/https/)
    expect(createMutate).not.toHaveBeenCalled()
  })

  it('shows the secret once after creating an app', async () => {
    mockHooks()
    createMutate.mockResolvedValue({ app, clientSecret: 'the-secret-value' })
    const user = userEvent.setup()
    render(<SignInAppsPanel accountId="acc" isOwner />)

    await user.click(screen.getByRole('button', { name: 'Add app' }))
    await user.type(screen.getByLabelText('App name'), 'Robotics Club')
    await user.type(
      screen.getByLabelText(/Callback URLs/),
      'https://club.example/callback'
    )
    await user.click(screen.getByRole('button', { name: 'Add app' }))

    await waitFor(() =>
      expect(createMutate).toHaveBeenCalledWith({
        name: 'Robotics Club',
        redirectUris: ['https://club.example/callback'],
        postLogoutRedirectUris: [],
      })
    )
    expect(await screen.findByText('the-secret-value')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: /saved the secret/ }))
    expect(screen.queryByText('the-secret-value')).not.toBeInTheDocument()
  })
})

describe('operator navigation', () => {
  it('links to the sign-in apps with the account and owner flag', () => {
    const items = getNavigationForStudent(true, 'acc-1', true)
    const item = items.find(i => i.title === 'Sign-in Apps')
    expect(item?.href).toBe(
      '/dashboard/sign-in-apps?accountId=acc-1&isOwner=true'
    )
  })
})

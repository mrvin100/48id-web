// @vitest-environment node
/**
 * Two errors seen when switching between the student and operator views:
 * the theme button hydrated with another icon than the server sent, and a
 * successful token refresh was reported as a failure.
 */

import { describe, expect, it, vi } from 'vitest'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'

vi.mock('next-themes', () => ({
  useTheme: () => ({ theme: 'light', setTheme: vi.fn() }),
}))

import { ThemeToggle } from '@/components/layouts/dashboard-shell'
import { AuthService } from '@/services/auth.service'

// The test setup mocks ky globally; these tests need the real client.
const { default: ky } = await vi.importActual<typeof import('ky')>('ky')

/**
 * The service calls the relative /api prefix, which only resolves in a
 * browser; tests give it a real client on an absolute origin.
 */
function authService(fetch: typeof globalThis.fetch) {
  const service = new AuthService()
  Object.assign(service, {
    httpClient: ky.create({
      prefixUrl: 'http://localhost/api',
      retry: 0,
      fetch,
    }),
  })
  return service
}

describe('ThemeToggle', () => {
  it('renders the neutral icon on the server, whatever theme the browser stored', () => {
    const html = renderToString(createElement(ThemeToggle))
    expect(html).toContain('lucide-monitor')
    expect(html).not.toContain('lucide-sun')
  })
})

describe('AuthService.getCurrentUser', () => {
  const profile = {
    id: 'u1',
    matricule: 'K48-B1-1',
    email: 'aline.ngono@k48.io',
    name: 'Aline Ngono',
    status: 'ACTIVE',
    roles: ['STUDENT', 'OPERATOR'],
    profileCompleted: true,
    createdAt: '2026-12-17T10:00:00Z',
    updatedAt: '2026-12-17T10:00:00Z',
  }

  it('renews the session, then returns the profile from /api/me', async () => {
    const calls: string[] = []
    const fetch = vi.fn(async (input: Request | string) => {
      const url = typeof input === 'string' ? input : input.url
      calls.push(url)
      const body = url.endsWith('/auth/refresh')
        ? { success: true, message: 'Token refreshed successfully' }
        : profile
      return new Response(JSON.stringify(body), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    })

    const user = await authService(
      fetch as typeof globalThis.fetch
    ).getCurrentUser()

    expect(calls.map(url => new URL(url).pathname)).toEqual([
      '/api/auth/refresh',
      '/api/me',
    ])
    expect(user).toMatchObject({
      matricule: 'K48-B1-1',
      roles: ['STUDENT', 'OPERATOR'],
      firstName: 'Aline',
      lastName: 'Ngono',
    })
  })

  it('returns null when the session cannot be renewed', async () => {
    const fetch = vi.fn(
      async () =>
        new Response(
          JSON.stringify({ success: false, message: 'No refresh token' }),
          { status: 401, headers: { 'Content-Type': 'application/json' } }
        )
    )

    expect(
      await authService(fetch as typeof globalThis.fetch).getCurrentUser()
    ).toBeNull()
  })
})

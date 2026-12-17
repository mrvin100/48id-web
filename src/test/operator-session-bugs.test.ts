// @vitest-environment node
/**
 * Bugs found while testing the portal locally: an operator account with no
 * API key, the sidebar rendered on the server, and sign-out.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest'
import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { NextRequest } from 'next/server'

const kyPost = vi.fn()

vi.mock('ky', () => ({
  default: {
    post: (...args: unknown[]) => kyPost(...args),
    create: () => ({}),
  },
}))

const cookieValues: Record<string, string> = {}
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) =>
      cookieValues[name] ? { value: cookieValues[name] } : undefined,
    set: vi.fn(),
    delete: vi.fn(),
  }),
}))

import { config } from '@/lib/env'
import { GET as getOperatorApiKey } from '@/app/api/operator/api-keys/route'
import { POST as logout } from '@/app/api/auth/logout/route'
import { useOperatorHydrated } from '@/stores/operator-store'
import { isPublicAuthPath } from '@/lib/api/client'

beforeEach(() => {
  kyPost.mockReset()
  vi.unstubAllGlobals()
  for (const key of Object.keys(cookieValues)) delete cookieValues[key]
  cookieValues[config.auth.jwtCookieName] = 'access'
  cookieValues[config.auth.refreshCookieName] = 'refresh'
})

describe('GET /api/operator/api-keys', () => {
  it('answers null when the account has no key yet (48ID sends 204)', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => new Response(null, { status: 204 }))
    )
    const res = await getOperatorApiKey(
      new NextRequest(
        'http://localhost:3000/api/operator/api-keys?accountId=a1'
      )
    )
    expect(res.status).toBe(200)
    expect(await res.json()).toBeNull()
  })

  it('passes the key on when there is one', async () => {
    const key = { id: 'k1', applicationName: 'Equipe 48hub' }
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => Response.json(key))
    )
    const res = await getOperatorApiKey(
      new NextRequest(
        'http://localhost:3000/api/operator/api-keys?accountId=a1'
      )
    )
    expect(await res.json()).toEqual(key)
  })
})

describe('POST /api/auth/logout', () => {
  it('sends the refresh token under the name 48ID reads', async () => {
    kyPost.mockResolvedValue(new Response(null, { status: 204 }))
    const res = await logout(
      new NextRequest('http://localhost:3000/api/auth/logout', {
        method: 'POST',
      })
    )
    expect(res.status).toBe(200)
    expect(kyPost).toHaveBeenCalledWith(
      expect.stringContaining('/auth/logout'),
      expect.objectContaining({ json: { refresh_token: 'refresh' } })
    )
  })
})

describe('useOperatorHydrated on the server', () => {
  it('renders without sessionStorage instead of throwing', () => {
    function Probe() {
      return createElement('span', null, String(useOperatorHydrated()))
    }
    expect(renderToString(createElement(Probe))).toContain('false')
  })
})

describe('isPublicAuthPath', () => {
  it('knows the pages used without a session', () => {
    expect(isPublicAuthPath('/login')).toBe(true)
    expect(isPublicAuthPath('/accept-operator-invite')).toBe(true)
    expect(isPublicAuthPath('/dashboard')).toBe(false)
    expect(isPublicAuthPath('/loginx')).toBe(false)
  })
})

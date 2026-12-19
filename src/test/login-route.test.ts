// @vitest-environment node
/**
 * The BFF sign-in route accepts staff identifiers, leaves the account
 * check to 48ID and passes 48ID's refusals on with their own status.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

const post = vi.fn()

vi.mock('ky', () => ({
  default: { post: (...args: unknown[]) => post(...args) },
  TimeoutError: class TimeoutError extends Error {},
  HTTPError: class HTTPError extends Error {
    constructor(public response: Response) {
      super(`Request failed with status code ${response.status}`)
      this.name = 'HTTPError'
    }
  },
}))
vi.mock('next/headers', () => ({
  cookies: async () => ({ set: vi.fn(), get: vi.fn(), delete: vi.fn() }),
}))

import { HTTPError } from 'ky'
import { POST } from '@/app/api/auth/login/route'

function request(body: unknown) {
  return new NextRequest('http://localhost:3000/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json' },
  })
}

describe('POST /api/auth/login', () => {
  beforeEach(() => {
    post.mockReset()
    post.mockReturnValue({
      json: async () => ({
        access_token: 'access',
        refresh_token: 'refresh',
        token_type: 'Bearer',
        expires_in: 900,
        requires_password_change: false,
        user: {
          id: 'u1',
          matricule: 'ADMIN-001',
          name: 'System Admin',
          roles: ['ADMIN'],
          status: 'ACTIVE',
        },
      }),
    })
  })

  it('sends the first admin identifier to 48ID', async () => {
    const res = await POST(
      request({ matricule: ' ADMIN-001 ', password: 'admin123' })
    )
    expect(res.status).toBe(200)
    expect(post).toHaveBeenCalledWith(
      expect.stringContaining('/auth/login'),
      expect.objectContaining({
        json: { matricule: 'ADMIN-001', password: 'admin123' },
      })
    )
  })

  it('refuses an empty matricule without calling 48ID', async () => {
    const res = await POST(request({ matricule: '', password: 'x' }))
    expect(res.status).toBe(400)
    expect(post).not.toHaveBeenCalled()
  })

  function refuse(status: number, body: object, headers: HeadersInit = {}) {
    const response = new Response(JSON.stringify(body), {
      status,
      headers: { 'content-type': 'application/problem+json', ...headers },
    })
    const HttpError = HTTPError as unknown as new (r: Response) => Error
    post.mockReturnValue({
      json: async () => {
        throw new HttpError(response)
      },
    })
  }

  it('answers a wrong password with 401 and the message from 48ID', async () => {
    refuse(401, {
      status: 401,
      detail: 'Matricule or password is incorrect.',
      code: 'INVALID_CREDENTIALS',
    })
    const res = await POST(request({ matricule: 'ADMIN-001', password: 'x' }))
    expect(res.status).toBe(401)
    expect(await res.json()).toEqual({
      success: false,
      message: 'Matricule or password is incorrect.',
    })
  })

  it('keeps the rate limit status and its Retry-After header', async () => {
    refuse(429, { status: 429 }, { 'retry-after': '30' })
    const res = await POST(request({ matricule: 'K48-B1-1', password: 'x' }))
    expect(res.status).toBe(429)
    expect(res.headers.get('Retry-After')).toBe('30')
    expect((await res.json()).message).toBe(
      'Too many sign-in attempts for this matricule. Try again in 30 seconds.'
    )
  })

  it('says how many tries remain after a wrong password', async () => {
    refuse(401, {
      status: 401,
      code: 'INVALID_CREDENTIALS',
      detail: 'Matricule or password is incorrect.',
      remainingAttempts: 2,
    })
    const res = await POST(request({ matricule: 'K48-B1-1', password: 'x' }))
    expect(res.status).toBe(401)
    expect((await res.json()).message).toBe(
      'Matricule or password is incorrect. You have 2 tries left before a 15-minute lock.'
    )
  })

  it('reports a 48ID server failure as 502, not as a portal error', async () => {
    refuse(500, { status: 500, detail: 'boom' })
    const res = await POST(request({ matricule: 'K48-B1-1', password: 'x' }))
    expect(res.status).toBe(502)
    const body = await res.json()
    expect(body.message).not.toContain('boom')
    expect(body.message).toContain('try again in 3 to 5 minutes')
  })
})

// @vitest-environment node
/**
 * The BFF sign-in route accepts staff identifiers and leaves the account
 * check to 48ID.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

const post = vi.fn()

vi.mock('ky', () => ({
  default: { post: (...args: unknown[]) => post(...args) },
  TimeoutError: class TimeoutError extends Error {},
}))
vi.mock('next/headers', () => ({
  cookies: async () => ({ set: vi.fn(), get: vi.fn(), delete: vi.fn() }),
}))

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
})

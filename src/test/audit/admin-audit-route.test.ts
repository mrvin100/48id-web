/**
 * Admin audit BFF: uses the user name and matricule the backend sends and
 * only looks up users for entries that lack them (48ID-S5-US-04).
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { NextRequest } from 'next/server'
import { cookies } from 'next/headers'
import { GET } from '@/app/api/admin/audit-log/route'

const page = (content: unknown[]) => ({
  content,
  totalElements: content.length,
  totalPages: 1,
  size: 20,
  number: 0,
  first: true,
  last: true,
})

describe('GET /api/admin/audit-log', () => {
  const fetchMock = vi.fn()

  beforeEach(() => {
    vi.mocked(cookies).mockReturnValue({
      get: () => ({ value: 'jwt' }),
    } as never)
    vi.stubGlobal('fetch', fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    fetchMock.mockReset()
  })

  it('keeps backend names and resolves only the entries without them', async () => {
    fetchMock.mockImplementation(async (url: string) => {
      if (url.includes('/admin/audit-log'))
        return Response.json(
          page([
            {
              id: '1',
              userId: 'u1',
              userName: 'Ada Lovelace',
              userMatricule: 'K48-B1-1',
              action: 'LOGIN_SUCCESS',
            },
            { id: '2', userId: 'u2', action: 'LOGIN_FAILED' },
            { id: '3', userId: null, action: 'API_KEY_CREATED' },
          ])
        )
      return Response.json({ name: 'Alan Turing', matricule: 'K48-B1-2' })
    })

    const res = await GET(
      new NextRequest('http://localhost/api/admin/audit-log?page=0&size=20')
    )
    const body = await res.json()

    const userCalls = fetchMock.mock.calls.filter(([url]) =>
      String(url).includes('/admin/users/')
    )
    expect(userCalls).toHaveLength(1)
    expect(String(userCalls[0]?.[0])).toContain('/admin/users/u2')
    expect(body.content[0]).toMatchObject({
      userName: 'Ada Lovelace',
      userMatricule: 'K48-B1-1',
    })
    expect(body.content[1]).toMatchObject({
      userName: 'Alan Turing',
      userMatricule: 'K48-B1-2',
    })
    expect(body.content[2].userName).toBeUndefined()
  })

  it('keeps the backend error message', async () => {
    fetchMock.mockResolvedValue(
      Response.json({ detail: 'Invalid date range' }, { status: 400 })
    )
    const res = await GET(
      new NextRequest('http://localhost/api/admin/audit-log?from=2026-12-16')
    )
    expect(res.status).toBe(400)
    expect((await res.json()).error).toBe('Invalid date range')
  })
})

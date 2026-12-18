// @vitest-environment node
/** Adding one person from the admin form, without a CSV file. */

import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

const cookieValues: Record<string, string> = {}
vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) =>
      cookieValues[name] ? { value: cookieValues[name] } : undefined,
  }),
}))

import { config } from '@/lib/env'
import { POST } from '@/app/api/users/route'
import { createUserErrorMessage } from '@/components/modules/users/add-user-dialog'

const person = {
  matricule: 'K48-B3-1',
  email: 'vincent.youmssi@k48.io',
  name: 'Vincent Youmssi',
  batch: 'B3',
  specialization: 'Software Engineering',
  role: 'ADMIN',
}

function request(body: unknown) {
  return new NextRequest('http://localhost:3000/api/users', {
    method: 'POST',
    body: JSON.stringify(body),
  })
}

beforeEach(() => {
  vi.unstubAllGlobals()
  for (const key of Object.keys(cookieValues)) delete cookieValues[key]
  cookieValues[config.auth.jwtCookieName] = 'admin-token'
})

describe('POST /api/users', () => {
  it('sends the person to 48ID with the admin token and answers 201', async () => {
    const fetch = vi.fn(
      async () =>
        new Response(
          JSON.stringify({ id: 'u1', ...person, roles: ['ADMIN'] }),
          {
            status: 201,
            headers: { 'Content-Type': 'application/json' },
          }
        )
    )
    vi.stubGlobal('fetch', fetch)

    const res = await POST(request(person))

    expect(res.status).toBe(201)
    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit]
    expect(url).toBe(`${config.backend.apiUrl}/admin/users`)
    expect(init.method).toBe('POST')
    expect((init.headers as Record<string, string>).Authorization).toBe(
      'Bearer admin-token'
    )
    expect(JSON.parse(init.body as string)).toEqual(person)
  })

  it('passes a refusal from 48ID on with its code', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async () =>
          new Response(
            JSON.stringify({
              detail: 'Matricule already exists',
              code: 'MATRICULE_ALREADY_EXISTS',
            }),
            { status: 409 }
          )
      )
    )

    const res = await POST(request(person))

    expect(res.status).toBe(409)
    expect(await res.json()).toMatchObject({ code: 'MATRICULE_ALREADY_EXISTS' })
  })

  it('passes the no-email choice and never lets the answer be cached', async () => {
    const fetch = vi.fn(
      async () =>
        new Response(
          JSON.stringify({ id: 'u1', ...person, temporaryPassword: 'tmp' }),
          { status: 201, headers: { 'Content-Type': 'application/json' } }
        )
    )
    vi.stubGlobal('fetch', fetch)

    const res = await POST(
      request({ ...person, email: 'vincent@gmail.com', sendEmail: false })
    )

    expect(res.headers.get('Cache-Control')).toBe('no-store')
    const [, init] = fetch.mock.calls[0] as unknown as [string, RequestInit]
    expect(JSON.parse(init.body as string)).toMatchObject({
      email: 'vincent@gmail.com',
      sendEmail: false,
    })
    expect(await res.json()).toMatchObject({ temporaryPassword: 'tmp' })
  })

  it('asks for a session', async () => {
    delete cookieValues[config.auth.jwtCookieName]
    expect((await POST(request(person))).status).toBe(401)
  })
})

describe('createUserErrorMessage', () => {
  const failed = (body: unknown) => ({
    response: new Response(JSON.stringify(body), { status: 400 }),
  })

  it('says in words what 48ID refused', async () => {
    expect(
      await createUserErrorMessage(failed({ code: 'INVALID_EMAIL_FORMAT' }))
    ).toBe('The email address is not valid.')
    expect(
      await createUserErrorMessage(
        failed({ error: 'INVALID_MATRICULE_FORMAT: prefix does not match' })
      )
    ).toContain('must match the batch')
  })

  it('falls back to the message 48ID gave', async () => {
    expect(await createUserErrorMessage(failed({ error: 'Boom' }))).toBe('Boom')
  })
})

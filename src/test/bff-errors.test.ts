/**
 * BFF error mapping: routes keep the backend ProblemDetail message and code.
 */

import { describe, it, expect } from 'vitest'
import { backendError, readBffError } from '@/lib/bff/errors'

function problem(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/problem+json' },
  })
}

describe('backendError', () => {
  it('keeps the detail and code of a ProblemDetail', async () => {
    const res = await backendError(
      problem(409, { detail: 'Matricule already exists', code: 'DUPLICATE' })
    )
    expect(res.status).toBe(409)
    expect(await res.json()).toMatchObject({
      error: 'Matricule already exists',
      code: 'DUPLICATE',
    })
  })

  it('falls back to the status when the body is not JSON', async () => {
    const res = await backendError(new Response('oops', { status: 502 }))
    expect(res.status).toBe(502)
    expect((await res.json()).error).toBe('Backend error: 502')
  })

  it('can map the status, e.g. a backend 401 to 400', async () => {
    const res = await backendError(problem(401, { detail: 'Wrong' }), {
      status: 400,
    })
    expect(res.status).toBe(400)
  })
})

describe('readBffError', () => {
  it('reads the error a BFF response carries', async () => {
    const response = new Response(JSON.stringify({ error: 'Key revoked' }), {
      status: 400,
    })
    expect(await readBffError({ response }, 'fallback')).toBe('Key revoked')
  })

  it('uses the fallback when there is no response', async () => {
    expect(await readBffError(new Error('network'), 'fallback')).toBe(
      'fallback'
    )
  })
})

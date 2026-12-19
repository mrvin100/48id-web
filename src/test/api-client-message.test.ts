/**
 * Pages show the message the BFF sent, not ky's generic status line.
 */

import { describe, expect, it } from 'vitest'
import { HTTPError } from 'ky'
import { showBffMessage } from '@/lib/api/client'

function httpError(status: number, body: string) {
  const request = new Request('http://localhost/api/operator/traffic')
  const response = new Response(body, { status })
  return new HTTPError(response, request, {} as never)
}

describe('showBffMessage', () => {
  it('uses the BFF message when there is one', async () => {
    const error = await showBffMessage(
      httpError(
        502,
        JSON.stringify({
          error: '48ID is not responding right now.',
          code: 'BACKEND_UNAVAILABLE',
        })
      )
    )
    expect(error.message).toBe('48ID is not responding right now.')
  })

  it('keeps the original message when the body has none', async () => {
    const original = httpError(500, 'oops')
    const before = original.message
    const error = await showBffMessage(original)
    expect(error.message).toBe(before)
  })
})

import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { config } from '@/lib/env'
import { backendError } from '@/lib/bff/errors'

const ID_PATTERN = /^[0-9a-fA-F-]{36}$/

/**
 * Forwards an operator call to 48ID with the session token. The account and app
 * ids are checked to be UUIDs so they cannot change the backend path.
 */
export async function forwardOperatorCall(
  request: NextRequest,
  path: string,
  method: 'GET' | 'POST' | 'PUT' | 'DELETE',
  options: { body?: boolean; successStatus?: number } = {}
) {
  const cookieStore = await cookies()
  const jwtToken = cookieStore.get(config.auth.jwtCookieName)?.value
  if (!jwtToken)
    return NextResponse.json(
      { error: 'Authentication required' },
      { status: 401 }
    )

  const accountId = new URL(request.url).searchParams.get('accountId')
  if (!accountId || !ID_PATTERN.test(accountId))
    return NextResponse.json(
      { error: 'accountId is required' },
      { status: 400 }
    )

  const headers: Record<string, string> = {
    Authorization: `Bearer ${jwtToken}`,
  }
  let body: string | undefined
  if (options.body) {
    headers['Content-Type'] = 'application/json'
    body = JSON.stringify(await request.json().catch(() => ({})))
  }

  const response = await fetch(
    `${config.backend.apiUrl}/${path}?accountId=${encodeURIComponent(accountId)}`,
    { method, headers, body }
  )
  if (!response.ok) return backendError(response)
  if (response.status === 204) return new NextResponse(null, { status: 204 })
  return NextResponse.json(await response.json(), {
    status: options.successStatus ?? 200,
  })
}

export function isValidId(value: string) {
  return ID_PATTERN.test(value)
}

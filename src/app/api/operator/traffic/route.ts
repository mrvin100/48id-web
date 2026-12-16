import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { config } from '@/lib/env'
import { forwardPagingParams, withQuery } from '@/lib/bff/pagination'

export async function GET(request: NextRequest) {
  const cookieStore = await cookies()
  const jwtToken = cookieStore.get(config.auth.jwtCookieName)?.value
  if (!jwtToken)
    return NextResponse.json(
      { error: 'Authentication required' },
      { status: 401 }
    )

  const searchParams = new URL(request.url).searchParams
  const accountId = searchParams.get('accountId')
  if (!accountId)
    return NextResponse.json(
      { error: 'accountId is required' },
      { status: 400 }
    )

  const query = forwardPagingParams(
    searchParams,
    new URLSearchParams({ accountId })
  )
  const response = await fetch(
    withQuery(`${config.backend.apiUrl}/operator/traffic`, query),
    { headers: { Authorization: `Bearer ${jwtToken}` } }
  )
  if (!response.ok)
    return NextResponse.json(
      { error: `Backend error: ${response.status}` },
      { status: response.status }
    )
  return NextResponse.json(await response.json())
}

import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { config } from '@/lib/env'
import { forwardPagingParams, withQuery } from '@/lib/bff/pagination'

async function getToken() {
  const cookieStore = await cookies()
  return cookieStore.get(config.auth.jwtCookieName)?.value
}

/** GET /api/operator/accounts/:id/members — members of an operator account (paged: page, size) */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const jwtToken = await getToken()
  if (!jwtToken)
    return NextResponse.json(
      { error: 'Authentication required' },
      { status: 401 }
    )

  const { id } = await params
  const query = forwardPagingParams(new URL(request.url).searchParams)
  const response = await fetch(
    withQuery(
      `${config.backend.apiUrl}/operator/accounts/${id}/members`,
      query
    ),
    { headers: { Authorization: `Bearer ${jwtToken}` } }
  )
  if (!response.ok)
    return NextResponse.json(
      { error: `Backend error: ${response.status}` },
      { status: response.status }
    )
  return NextResponse.json(await response.json())
}

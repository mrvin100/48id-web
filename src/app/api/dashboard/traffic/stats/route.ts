import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { config } from '@/lib/env'

const GRANULARITIES = ['HOUR', 'DAY', 'WEEK', 'MONTH']
const ISO_INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?Z$/

/**
 * GET /api/dashboard/traffic/stats
 * Proxies GET /admin/traffic/stats: API calls per time bucket and operator
 * actions per operator, ready for charts. Requires ADMIN role.
 * Query: granularity (HOUR | DAY | WEEK | MONTH), optional from / to (ISO instants).
 */
export async function GET(request: NextRequest) {
  const cookieStore = await cookies()
  const jwtToken = cookieStore.get(config.auth.jwtCookieName)?.value
  if (!jwtToken)
    return NextResponse.json(
      { error: 'Authentication required' },
      { status: 401 }
    )

  const searchParams = new URL(request.url).searchParams
  const params = new URLSearchParams()
  const granularity = searchParams.get('granularity')
  if (granularity && GRANULARITIES.includes(granularity))
    params.set('granularity', granularity)
  for (const key of ['from', 'to']) {
    const value = searchParams.get(key)
    if (value && ISO_INSTANT.test(value)) params.set(key, value)
  }

  const query = params.toString()
  const response = await fetch(
    `${config.backend.apiUrl}/admin/traffic/stats${query ? `?${query}` : ''}`,
    { headers: { Authorization: `Bearer ${jwtToken}` } }
  )
  if (!response.ok)
    return NextResponse.json(
      { error: `Backend error: ${response.status}` },
      { status: response.status }
    )
  return NextResponse.json(await response.json())
}

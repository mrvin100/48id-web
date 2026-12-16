import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { config } from '@/lib/env'
import { backendError } from '@/lib/bff/errors'
import { forwardDateRange } from '@/lib/bff/date-range'

export async function GET(request: NextRequest) {
  const cookieStore = await cookies()
  const jwtToken = cookieStore.get(config.auth.jwtCookieName)?.value
  if (!jwtToken)
    return NextResponse.json(
      { error: 'Authentication required' },
      { status: 401 }
    )

  const { searchParams } = new URL(request.url)
  const accountId = searchParams.get('accountId')
  if (!accountId)
    return NextResponse.json(
      { error: 'accountId is required' },
      { status: 400 }
    )

  const params = new URLSearchParams({ accountId })
  const page = searchParams.get('page') || '0'
  const size = searchParams.get('size') || '20'
  params.set('page', page)
  params.set('size', size)
  const eventType = searchParams.get('eventType')
  if (eventType) params.set('eventType', eventType)
  const matricule = searchParams.get('matricule')
  if (matricule && /^K48-B\d+-\d+$/i.test(matricule))
    params.set('matricule', matricule.toUpperCase())
  const status = searchParams.get('status')
  if (status && ['SUCCESS', 'FAILURE', 'ERROR'].includes(status))
    params.set('status', status)
  forwardDateRange(searchParams, params)

  const response = await fetch(
    `${config.backend.apiUrl}/operator/audit-log?${params}`,
    { headers: { Authorization: `Bearer ${jwtToken}` } }
  )
  if (!response.ok) return backendError(response)
  return NextResponse.json(await response.json())
}

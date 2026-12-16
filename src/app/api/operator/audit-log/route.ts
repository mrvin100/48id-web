import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { config } from '@/lib/env'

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
  const from = searchParams.get('from')
  const to = searchParams.get('to')
  if (eventType) params.set('eventType', eventType)
  const matricule = searchParams.get('matricule')
  if (matricule && /^K48-B\d+-\d+$/i.test(matricule))
    params.set('matricule', matricule.toUpperCase())
  const status = searchParams.get('status')
  if (status && ['SUCCESS', 'FAILURE', 'ERROR'].includes(status))
    params.set('status', status)
  if (from && from.match(/^\d{4}-\d{2}-\d{2}$/))
    params.set('from', `${from}T00:00:00Z`)
  if (to && to.match(/^\d{4}-\d{2}-\d{2}$/)) params.set('to', `${to}T23:59:59Z`)

  const response = await fetch(
    `${config.backend.apiUrl}/operator/audit-log?${params}`,
    { headers: { Authorization: `Bearer ${jwtToken}` } }
  )
  if (!response.ok)
    return NextResponse.json(
      { error: `Backend error: ${response.status}` },
      { status: response.status }
    )
  return NextResponse.json(await response.json())
}

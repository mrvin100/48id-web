import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { config } from '@/lib/env'
import { backendError } from '@/lib/bff/errors'
import { forwardDateRange } from '@/lib/bff/date-range'

async function fetchUser(
  userId: string,
  token: string
): Promise<{ name: string; matricule: string } | null> {
  try {
    const res = await fetch(`${config.backend.apiUrl}/admin/users/${userId}`, {
      headers: { Authorization: `Bearer ${token}` },
    })
    if (!res.ok) return null
    const u = await res.json()
    return {
      name: u.name ?? `${u.firstName ?? ''} ${u.lastName ?? ''}`.trim(),
      matricule: u.matricule ?? '',
    }
  } catch {
    return null
  }
}

export async function GET(request: NextRequest) {
  try {
    const cookieStore = await cookies()
    const jwtToken = cookieStore.get(config.auth.jwtCookieName)?.value

    if (!jwtToken) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')
    const eventType = searchParams.get('eventType')
    const page = searchParams.get('page') || '0'
    const size = searchParams.get('size') || '20'

    const params = new URLSearchParams({ page, size })
    if (userId) params.set('userId', userId)
    if (eventType) params.set('eventType', eventType)
    const matricule = searchParams.get('matricule')
    if (matricule && /^K48-B\d+-\d+$/i.test(matricule))
      params.set('matricule', matricule.toUpperCase())
    const status = searchParams.get('status')
    if (status && ['SUCCESS', 'FAILURE', 'ERROR'].includes(status))
      params.set('status', status)
    forwardDateRange(searchParams, params)

    const response = await fetch(
      `${config.backend.apiUrl}/admin/audit-log?${params}`,
      {
        headers: {
          Authorization: `Bearer ${jwtToken}`,
          'Content-Type': 'application/json',
        },
      }
    )

    if (!response.ok) {
      return backendError(response)
    }

    const data = await response.json()

    // The backend sends userName and userMatricule with each entry. Older
    // backends do not, so only entries without them are resolved here, one
    // call per distinct user and at most MAX_AUDIT_USERS per page.
    type Entry = {
      userId?: string | null
      userName?: string | null
      userMatricule?: string | null
      [key: string]: unknown
    }
    const entries = data.content as Entry[]
    const MAX_AUDIT_USERS = 20
    const missingUserIds = [
      ...new Set(
        entries
          .filter(e => e.userId && !e.userMatricule)
          .map(e => e.userId as string)
      ),
    ].slice(0, MAX_AUDIT_USERS)

    const userMap = new Map<string, { name: string; matricule: string }>()
    await Promise.all(
      missingUserIds.map(async id => {
        const user = await fetchUser(id, jwtToken)
        if (user) userMap.set(id, user)
      })
    )

    data.content = entries.map(event => {
      const user = event.userId ? userMap.get(event.userId) : undefined
      return {
        ...event,
        userName: event.userName || user?.name || undefined,
        userMatricule: event.userMatricule || user?.matricule || undefined,
      }
    })

    return NextResponse.json(data)
  } catch (error) {
    console.error('API audit-log route error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch audit log' },
      { status: 500 }
    )
  }
}

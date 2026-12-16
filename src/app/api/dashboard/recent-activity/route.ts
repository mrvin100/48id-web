import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { config } from '@/lib/env'
import { backendError } from '@/lib/bff/errors'

export async function GET(_request: NextRequest) {
  try {
    // Get JWT token from cookies
    const cookieStore = await cookies()
    const jwtToken = cookieStore.get(config.auth.jwtCookieName)?.value

    if (!jwtToken) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Call the backend dashboard recent activity endpoint
    const backendUrl = `${config.backend.apiUrl}/admin/dashboard/recent-activity`

    const response = await fetch(backendUrl, {
      headers: {
        Authorization: `Bearer ${jwtToken}`,
        'Content-Type': 'application/json',
      },
    })

    if (!response.ok) {
      return backendError(response)
    }

    const data = await response.json()
    return NextResponse.json(data)
  } catch (error) {
    console.error('Error fetching recent activity:', error)
    return NextResponse.json(
      {
        error: 'Failed to fetch recent activity from backend',
        message: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    )
  }
}

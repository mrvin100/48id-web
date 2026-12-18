import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { config } from '@/lib/env'
import { backendError } from '@/lib/bff/errors'

export async function GET(request: NextRequest) {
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

    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const batch = searchParams.get('batch')
    const role = searchParams.get('role')
    const search = searchParams.get('search')?.trim().slice(0, 100)
    const page = searchParams.get('page') || '0'
    const size = searchParams.get('size') || '20'
    const sort = searchParams.get('sort') || 'createdAt,desc'

    // Build query parameters for backend
    const params = new URLSearchParams({
      page,
      size,
      sort,
    })

    if (status) params.append('status', status)
    if (batch) params.append('batch', batch)
    if (role) params.append('role', role)
    if (search) params.append('search', search)

    // Call the backend admin users endpoint
    const backendUrl = `${config.backend.apiUrl}/admin/users?${params.toString()}`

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
    // Log full error internally for debugging
    console.error('API users route error:', error)
    // Return generic error to client - never expose internal details
    return NextResponse.json(
      { error: 'Failed to fetch users' },
      { status: 500 }
    )
  }
}

/**
 * POST /api/users — an admin adds one person, as a student or an admin.
 * 48ID checks the same rules as a CSV row and sends the welcome email, or
 * returns the temporary password when the admin chose to hand it over.
 */
export async function POST(request: NextRequest) {
  try {
    const cookieStore = await cookies()
    const jwtToken = cookieStore.get(config.auth.jwtCookieName)?.value
    if (!jwtToken) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      )
    }

    const body = await request.json().catch(() => null)
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
    }

    const response = await fetch(`${config.backend.apiUrl}/admin/users`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${jwtToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    })
    if (!response.ok) return backendError(response)

    // The answer can hold a temporary password: never cache it.
    return NextResponse.json(await response.json(), {
      status: 201,
      headers: { 'Cache-Control': 'no-store' },
    })
  } catch (error) {
    console.error('API create user route error:', error)
    return NextResponse.json(
      { error: 'Failed to create the user' },
      { status: 500 }
    )
  }
}

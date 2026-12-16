import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { config } from '@/lib/env'
import { backendError } from '@/lib/bff/errors'

/**
 * POST /api/auth/change-password — the signed-in user changes their password.
 * The backend then revokes every refresh token, so the user signs in again.
 */
export async function POST(request: NextRequest) {
  const cookieStore = await cookies()
  const jwtToken = cookieStore.get(config.auth.jwtCookieName)?.value
  if (!jwtToken)
    return NextResponse.json(
      { error: 'Authentication required' },
      { status: 401 }
    )

  const { currentPassword, newPassword } = (await request.json()) as {
    currentPassword?: string
    newPassword?: string
  }
  const response = await fetch(
    `${config.backend.apiUrl}/auth/change-password`,
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${jwtToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ currentPassword, newPassword }),
    }
  )
  if (!response.ok)
    // A wrong current password comes back as 401; answer 400 so the client
    // does not mistake it for an expired session and try to refresh.
    return backendError(response, {
      status: response.status === 401 ? 400 : response.status,
    })
  return NextResponse.json({ success: true })
}

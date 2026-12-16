import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { config } from '@/lib/env'
import { backendError } from '@/lib/bff/errors'

/** PUT /api/users/:id/role — admin changes a user's role (STUDENT or ADMIN). */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const cookieStore = await cookies()
  const jwtToken = cookieStore.get(config.auth.jwtCookieName)?.value
  if (!jwtToken)
    return NextResponse.json(
      { error: 'Authentication required' },
      { status: 401 }
    )

  const response = await fetch(
    `${config.backend.apiUrl}/admin/users/${encodeURIComponent(id)}/role`,
    {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${jwtToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(await request.json()),
    }
  )
  if (!response.ok) return backendError(response)
  return NextResponse.json(await response.json())
}

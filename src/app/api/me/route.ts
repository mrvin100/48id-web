import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { config } from '@/lib/env'
import { backendError } from '@/lib/bff/errors'

async function getToken() {
  const cookieStore = await cookies()
  return cookieStore.get(config.auth.jwtCookieName)?.value
}

/** GET /api/me — profile of the signed-in user. */
export async function GET() {
  const jwtToken = await getToken()
  if (!jwtToken)
    return NextResponse.json(
      { error: 'Authentication required' },
      { status: 401 }
    )

  const response = await fetch(`${config.backend.apiUrl}/me`, {
    headers: { Authorization: `Bearer ${jwtToken}` },
  })
  if (!response.ok) return backendError(response)
  return NextResponse.json(await response.json())
}

/** PUT /api/me — the user updates their own phone and specialization. */
export async function PUT(request: NextRequest) {
  const jwtToken = await getToken()
  if (!jwtToken)
    return NextResponse.json(
      { error: 'Authentication required' },
      { status: 401 }
    )

  const { phone, specialization } = (await request.json()) as {
    phone?: string
    specialization?: string
  }
  const response = await fetch(`${config.backend.apiUrl}/me`, {
    method: 'PUT',
    headers: {
      Authorization: `Bearer ${jwtToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ phone, specialization }),
  })
  if (!response.ok) return backendError(response)
  return NextResponse.json(await response.json())
}

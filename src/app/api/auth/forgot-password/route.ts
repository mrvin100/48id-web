import { NextRequest, NextResponse } from 'next/server'
import { config } from '@/lib/env'

/**
 * POST /api/auth/forgot-password — public. Asks the backend to email a reset
 * link. The backend answers 200 whether or not the email is registered, so the
 * response never reveals which addresses have an account.
 */
export async function POST(request: NextRequest) {
  try {
    const { email } = (await request.json()) as { email?: string }
    if (!email)
      return NextResponse.json(
        { success: false, message: 'Email is required' },
        { status: 400 }
      )

    const response = await fetch(
      `${config.backend.apiUrl}/auth/forgot-password`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      }
    )
    const data = await response.json().catch(() => ({}))

    if (!response.ok) {
      const message =
        response.status === 429
          ? 'Too many requests. Please try again later.'
          : (data.detail ?? data.message ?? 'Could not send the reset email')
      return NextResponse.json(
        { success: false, message },
        { status: response.status }
      )
    }

    return NextResponse.json({ success: true, message: data.message })
  } catch (error) {
    console.error('Forgot password BFF error:', error)
    return NextResponse.json(
      { success: false, message: 'Service unavailable' },
      { status: 503 }
    )
  }
}

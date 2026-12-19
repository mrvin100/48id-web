import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import ky, { HTTPError, TimeoutError } from 'ky'
import {
  BACKEND_UNAVAILABLE_MESSAGE,
  signInRetryMessage,
} from '@/lib/bff/retry-messages'
import { LoginRequest, LoginResponse, User } from '@/types/auth.types'
import { config } from '@/lib/env'
import {
  REMEMBER_COOKIE,
  REMEMBERED_SESSION_SECONDS,
  sessionCookieOptions,
} from '@/lib/auth/session-cookies'
import { ROUTES } from '@/lib/routes'
import { loginSchema } from '@/lib/validations'
export async function POST(request: NextRequest) {
  try {
    // Parse request body
    let body: LoginRequest
    try {
      body = await request.json()
    } catch {
      return NextResponse.json(
        {
          success: false,
          message: 'Invalid request body. Please try again.',
        } as LoginResponse,
        { status: 400 }
      )
    }

    // Same rules as the sign-in form: 48ID decides whether the account
    // exists, so staff identifiers such as ADMIN-001 are accepted.
    const parsed = loginSchema.safeParse(body)
    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          message: parsed.error.issues[0]?.message ?? 'Invalid credentials',
        } as LoginResponse,
        { status: 400 }
      )
    }
    const credentials = parsed.data
    const remember =
      (body as { rememberMe?: unknown } | null)?.rememberMe === true

    // Call backend authentication API
    const backendResponse = await ky
      .post(`${config.backend.apiUrl}/auth/login`, {
        json: {
          matricule: credentials.matricule,
          password: credentials.password,
        },
        timeout: config.backend.timeout,
        retry: 0, // No retries for login — avoids duplicate auth attempts and compounding timeouts
      })
      .json<{
        access_token: string
        refresh_token: string
        token_type: string
        expires_in: number
        requires_password_change: boolean
        user: {
          id: string
          matricule: string
          email: string
          name: string
          roles: string[]
          batch?: string
          specialization?: string
          status: string
          profile_completed: boolean
          profileCompleted: boolean
          last_login_at?: string
          lastLoginAt?: string
          created_at?: string
          createdAt: string
          updated_at?: string
          updatedAt: string
          profilePicture?: string
        }
      }>()

    if (!backendResponse.access_token || !backendResponse.user) {
      return NextResponse.json(
        {
          success: false,
          message: 'Authentication failed',
        } as LoginResponse,
        { status: 401 }
      )
    }

    // Derive first/last name from the full name field
    const nameParts = (backendResponse.user.name ?? '').trim().split(/\s+/)
    const firstName = nameParts[0] ?? ''
    const lastName = nameParts.slice(1).join(' ')

    const user: User = {
      id: backendResponse.user.id,
      matricule: backendResponse.user.matricule,
      email: backendResponse.user.email ?? '',
      name: backendResponse.user.name,
      batch: backendResponse.user.batch,
      specialization: backendResponse.user.specialization,
      status: backendResponse.user.status ?? 'ACTIVE',
      roles: backendResponse.user.roles ?? [],
      profileCompleted: backendResponse.user.profileCompleted ?? false,
      lastLoginAt:
        backendResponse.user.lastLoginAt ?? backendResponse.user.last_login_at,
      createdAt:
        backendResponse.user.createdAt ?? backendResponse.user.created_at,
      updatedAt:
        backendResponse.user.updatedAt ?? backendResponse.user.updated_at,
      firstName,
      lastName,
      profilePicture: backendResponse.user.profilePicture,
    }

    // Always redirect to /dashboard — role-based view is handled client-side
    const redirectUrl = ROUTES.DASHBOARD

    // Create response
    const response = NextResponse.json(
      {
        success: true,
        user,
        message: 'Login successful',
        redirectUrl,
        requiresPasswordChange:
          backendResponse.requires_password_change === true,
      } as LoginResponse,
      { status: 200 }
    )

    // Set HttpOnly cookies for tokens
    const cookieStore = await cookies()

    // Set JWT token cookie
    // Without "Remember me" the cookies end with the browser session.
    cookieStore.set(
      config.auth.jwtCookieName,
      backendResponse.access_token,
      sessionCookieOptions(remember, 60 * 60 * 24)
    )

    // Set refresh token cookie if provided
    if (backendResponse.refresh_token) {
      cookieStore.set(
        config.auth.refreshCookieName,
        backendResponse.refresh_token,
        sessionCookieOptions(remember, REMEMBERED_SESSION_SECONDS)
      )
    }
    if (remember) {
      cookieStore.set(
        REMEMBER_COOKIE,
        '1',
        sessionCookieOptions(true, REMEMBERED_SESSION_SECONDS)
      )
    } else {
      cookieStore.delete(REMEMBER_COOKIE)
    }

    return response
  } catch (error) {
    // 48ID answered with an error: pass its status and message on, so a
    // wrong password reads as a 401 and not as a server failure.
    if (error instanceof HTTPError) {
      return backendErrorResponse(error)
    }

    console.error('Login error:', error)

    // Handle specific error types
    if (error instanceof TimeoutError) {
      return NextResponse.json(
        {
          success: false,
          message: BACKEND_UNAVAILABLE_MESSAGE,
        } as LoginResponse,
        { status: 503 }
      )
    }

    if (error instanceof Error) {
      // Network or timeout errors (fallback string check)
      if (
        error.message.includes('timeout') ||
        error.message.includes('fetch') ||
        error.name === 'TimeoutError'
      ) {
        return NextResponse.json(
          {
            success: false,
            message: BACKEND_UNAVAILABLE_MESSAGE,
          } as LoginResponse,
          { status: 503 }
        )
      }
    }

    // Generic server error
    return NextResponse.json(
      {
        success: false,
        message: 'An unexpected error occurred. Please try again.',
      } as LoginResponse,
      { status: 500 }
    )
  }
}

const BACKEND_ERROR_FALLBACKS: Record<number, string> = {
  401: 'Matricule or password is incorrect.',
  429: 'Too many login attempts. Please wait before trying again.',
}

/**
 * Maps an error answer from 48ID to the portal's login response. Client
 * errors keep their status and 48ID's problem detail; server errors become
 * a 502 so the portal never blames the reader for a backend failure.
 */
async function backendErrorResponse(error: HTTPError) {
  const status = error.response.status
  const body = (await error.response
    .clone()
    .json()
    .catch(() => ({}))) as {
    detail?: unknown
    message?: unknown
    code?: unknown
    remainingAttempts?: unknown
    remainingSeconds?: unknown
    retryAfterSeconds?: unknown
  }
  const detail =
    typeof body.detail === 'string'
      ? body.detail
      : typeof body.message === 'string'
        ? body.message
        : undefined

  if (status >= 500) {
    console.error('Login error: 48ID answered', status)
    return NextResponse.json(
      {
        success: false,
        message: BACKEND_UNAVAILABLE_MESSAGE,
      } as LoginResponse,
      { status: 502 }
    )
  }

  const retryAfter = error.response.headers.get('retry-after')
  return NextResponse.json(
    {
      success: false,
      message:
        signInRetryMessage(status, body, retryAfter) ??
        detail ??
        BACKEND_ERROR_FALLBACKS[status] ??
        'Sign-in failed. Please try again.',
    } as LoginResponse,
    {
      status,
      headers: retryAfter ? { 'Retry-After': retryAfter } : undefined,
    }
  )
}

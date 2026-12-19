import { NextResponse } from 'next/server'
import { BACKEND_UNAVAILABLE_MESSAGE } from './retry-messages'

/** Gateway answers that mean 48ID itself is not answering. */
const UNAVAILABLE_STATUSES = new Set([502, 503, 504])

/**
 * Turns a failed backend response into a BFF error that keeps the backend's
 * ProblemDetail fields (detail, code), so the UI can show the real reason,
 * e.g. INVALID_STATUS_TRANSITION or PASSWORD_POLICY_VIOLATION.
 */
export async function backendError(
  response: Response,
  options: { status?: number } = {}
): Promise<NextResponse> {
  // 48ID down or restarting: its host answers with a gateway error and an
  // HTML page, so say plainly what happened and when to try again.
  if (UNAVAILABLE_STATUSES.has(response.status)) {
    return NextResponse.json(
      { error: BACKEND_UNAVAILABLE_MESSAGE, code: 'BACKEND_UNAVAILABLE' },
      { status: options.status ?? response.status }
    )
  }
  const body = (await response.json().catch(() => ({}))) as Record<
    string,
    unknown
  >
  return NextResponse.json(
    {
      error:
        (body.detail as string | undefined) ??
        (body.message as string | undefined) ??
        `Backend error: ${response.status}`,
      code: body.code,
      violations: body.violations,
    },
    { status: options.status ?? response.status }
  )
}

/** Reads the message a BFF error response carries, for toasts and alerts. */
export async function readBffError(
  error: unknown,
  fallback: string
): Promise<string> {
  const response = (error as { response?: Response })?.response
  if (!response) return fallback
  const body = (await response
    .clone()
    .json()
    .catch(() => ({}))) as { error?: string }
  return body.error ?? fallback
}

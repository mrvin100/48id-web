/**
 * Messages that tell the reader when they can try again, built from what 48ID
 * sends back: tries left after a wrong password, how long a lock or rate limit
 * lasts, or that 48ID itself is not answering.
 */

/** How long 48ID locks an account after too many wrong passwords. */
const LOCKOUT_MINUTES = 15

/** Shown when 48ID is down or restarting, instead of a bare status code. */
export const BACKEND_UNAVAILABLE_MESSAGE =
  '48ID is not responding right now, most likely because it is restarting. ' +
  'This usually takes a few minutes: try again in 3 to 5 minutes.'

/** "45 seconds" or "10 minutes", rounded up to the minute past one minute. */
export function formatWait(seconds: number): string {
  const whole = Math.max(1, Math.ceil(seconds))
  if (whole < 60) return `${whole} ${whole === 1 ? 'second' : 'seconds'}`
  const minutes = Math.ceil(whole / 60)
  return `${minutes} ${minutes === 1 ? 'minute' : 'minutes'}`
}

/** A positive whole number of seconds, or null. */
export function toSeconds(value: unknown): number | null {
  const number =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && /^\d{1,6}$/.test(value)
        ? Number(value)
        : NaN
  return Number.isFinite(number) && number > 0 ? number : null
}

type LoginProblem = {
  code?: unknown
  detail?: unknown
  message?: unknown
  remainingAttempts?: unknown
  remainingSeconds?: unknown
  retryAfterSeconds?: unknown
}

/**
 * The sign-in message for a 401 or 429 from 48ID, or null when 48ID sent
 * nothing these rules know about.
 */
export function signInRetryMessage(
  status: number,
  body: LoginProblem,
  retryAfterHeader: string | null
): string | null {
  if (status === 429) {
    const wait =
      toSeconds(body.retryAfterSeconds) ?? toSeconds(retryAfterHeader)
    return wait
      ? `Too many sign-in attempts for this matricule. Try again in ${formatWait(wait)}.`
      : 'Too many sign-in attempts for this matricule. Wait a few minutes before trying again.'
  }
  if (status === 401 && body.code === 'ACCOUNT_LOCKED') {
    const wait = toSeconds(body.remainingSeconds)
    return wait
      ? `Too many wrong passwords: your account is locked. Try again in ${formatWait(wait)}.`
      : 'Too many wrong passwords: your account is locked for a few minutes.'
  }
  if (status === 401 && body.code === 'INVALID_CREDENTIALS') {
    const left =
      typeof body.remainingAttempts === 'number' ? body.remainingAttempts : 0
    if (left > 0) {
      return `Matricule or password is incorrect. You have ${left} ${
        left === 1 ? 'try' : 'tries'
      } left before a ${LOCKOUT_MINUTES}-minute lock.`
    }
  }
  return null
}

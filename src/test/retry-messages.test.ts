/**
 * Sign-in messages say how many tries remain and when to try again.
 */

import { describe, expect, it } from 'vitest'
import { formatWait, signInRetryMessage } from '@/lib/bff/retry-messages'

describe('signInRetryMessage', () => {
  it('counts the tries left after a wrong password', () => {
    expect(
      signInRetryMessage(
        401,
        { code: 'INVALID_CREDENTIALS', remainingAttempts: 3 },
        null
      )
    ).toBe(
      'Matricule or password is incorrect. You have 3 tries left before a 15-minute lock.'
    )
    expect(
      signInRetryMessage(
        401,
        { code: 'INVALID_CREDENTIALS', remainingAttempts: 1 },
        null
      )
    ).toContain('You have 1 try left')
  })

  it('says how long a lock lasts', () => {
    expect(
      signInRetryMessage(
        401,
        { code: 'ACCOUNT_LOCKED', remainingSeconds: 840 },
        null
      )
    ).toBe(
      'Too many wrong passwords: your account is locked. Try again in 14 minutes.'
    )
  })

  it('says when the rate limit lets the matricule try again', () => {
    expect(signInRetryMessage(429, { retryAfterSeconds: 542 }, null)).toBe(
      'Too many sign-in attempts for this matricule. Try again in 10 minutes.'
    )
    expect(signInRetryMessage(429, {}, '30')).toContain(
      'Try again in 30 seconds.'
    )
    expect(signInRetryMessage(429, {}, null)).toContain('Wait a few minutes')
  })

  it('leaves other answers to the default message', () => {
    expect(
      signInRetryMessage(401, { code: 'ACCOUNT_SUSPENDED' }, null)
    ).toBeNull()
    expect(
      signInRetryMessage(401, { code: 'INVALID_CREDENTIALS' }, null)
    ).toBeNull()
  })
})

describe('formatWait', () => {
  it('rounds up to the minute past one minute', () => {
    expect(formatWait(1)).toBe('1 second')
    expect(formatWait(59)).toBe('59 seconds')
    expect(formatWait(60)).toBe('1 minute')
    expect(formatWait(61)).toBe('2 minutes')
  })
})

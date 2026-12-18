import { config } from '@/lib/env'

/**
 * Cookie that remembers the "Remember me" choice between sign-in and the
 * following refreshes. It holds no secret, only that the choice was made.
 */
export const REMEMBER_COOKIE = 'remember-me'

/** How long the session lasts on this device when the person ticks "Remember me". */
export const REMEMBERED_SESSION_SECONDS = 60 * 60 * 24 * 7

/**
 * Options for the session cookies. With "Remember me" they last `maxAge`
 * seconds; without it they are browser-session cookies, gone when the
 * browser closes.
 */
export function sessionCookieOptions(remember: boolean, maxAge: number) {
  return {
    httpOnly: true,
    secure: config.security.secureCookies,
    sameSite: 'strict' as const,
    path: '/',
    ...(remember ? { maxAge } : {}),
  }
}

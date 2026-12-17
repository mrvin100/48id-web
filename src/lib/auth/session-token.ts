/**
 * Session token verification.
 *
 * The `auth-token` cookie holds the access token issued by the 48ID backend.
 * 48ID signs it with RS256 and publishes its public keys at
 * `/.well-known/jwks.json`, so the portal verifies the signature with those
 * keys and checks the issuer. It never holds a signing secret of its own.
 */

import {
  createRemoteJWKSet,
  jwtVerify,
  type JWTVerifyGetKey,
  type JWTPayload,
} from 'jose'

export interface SessionTokenPayload {
  sub: string
  matricule: string
  role: string
  iat: number
  exp: number
  iss?: string
}

export interface SessionVerifierOptions {
  /** Resolves the signing key, usually 48ID's remote JWKS. */
  keys: JWTVerifyGetKey
  /** Expected `iss` claim, the value of JWT_ISSUER on the backend. */
  issuer: string
}

export type SessionVerifier = (
  token: string
) => Promise<SessionTokenPayload | null>

function isSessionPayload(
  payload: JWTPayload
): payload is JWTPayload & SessionTokenPayload {
  return (
    typeof payload.sub === 'string' &&
    typeof payload.matricule === 'string' &&
    typeof payload.role === 'string' &&
    typeof payload.iat === 'number' &&
    typeof payload.exp === 'number'
  )
}

export function createSessionVerifier({
  keys,
  issuer,
}: SessionVerifierOptions): SessionVerifier {
  return async token => {
    try {
      const { payload } = await jwtVerify(token, keys, {
        algorithms: ['RS256'],
        issuer,
      })
      return isSessionPayload(payload) ? payload : null
    } catch {
      return null
    }
  }
}

/** Builds a verifier that reads 48ID's public keys from its JWKS endpoint. */
export function createRemoteSessionVerifier(
  jwksUrl: string,
  issuer: string
): SessionVerifier {
  return createSessionVerifier({
    keys: createRemoteJWKSet(new URL(jwksUrl)),
    issuer,
  })
}

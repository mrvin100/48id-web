// @vitest-environment node
import { describe, expect, it, beforeAll } from 'vitest'
import {
  SignJWT,
  createLocalJWKSet,
  exportJWK,
  generateKeyPair,
  type JWTVerifyGetKey,
} from 'jose'
import { createSessionVerifier } from '@/lib/auth/session-token'

const ISSUER = 'http://localhost:8080'

type KeyPair = Awaited<ReturnType<typeof generateKeyPair>>

let backendKeys: KeyPair
let otherKeys: KeyPair
let jwks: JWTVerifyGetKey

async function sign(
  key: KeyPair['privateKey'],
  claims: Record<string, unknown> = {},
  options: { issuer?: string; expiresIn?: string; alg?: string } = {}
) {
  return new SignJWT({
    matricule: 'K48-2024-001',
    name: 'Awa Ngono',
    role: 'ROLE_ADMIN',
    batch: '2024',
    ...claims,
  })
    .setProtectedHeader({ alg: options.alg ?? 'RS256', kid: 'backend' })
    .setSubject('7f1c2a8e-0000-4000-8000-000000000001')
    .setIssuer(options.issuer ?? ISSUER)
    .setIssuedAt()
    .setExpirationTime(options.expiresIn ?? '15m')
    .sign(key)
}

describe('createSessionVerifier', () => {
  beforeAll(async () => {
    backendKeys = await generateKeyPair('RS256', { extractable: true })
    otherKeys = await generateKeyPair('RS256', { extractable: true })
    const jwk = await exportJWK(backendKeys.publicKey)
    jwks = createLocalJWKSet({
      keys: [{ ...jwk, kid: 'backend', alg: 'RS256', use: 'sig' }],
    })
  })

  it('accepts a token signed by the backend key', async () => {
    const verify = createSessionVerifier({ keys: jwks, issuer: ISSUER })
    const payload = await verify(await sign(backendKeys.privateKey))

    expect(payload).not.toBeNull()
    expect(payload?.matricule).toBe('K48-2024-001')
    expect(payload?.role).toBe('ROLE_ADMIN')
  })

  it('rejects a token signed by another key', async () => {
    const verify = createSessionVerifier({ keys: jwks, issuer: ISSUER })
    expect(await verify(await sign(otherKeys.privateKey))).toBeNull()
  })

  it('rejects a token from another issuer', async () => {
    const verify = createSessionVerifier({ keys: jwks, issuer: ISSUER })
    const token = await sign(
      backendKeys.privateKey,
      {},
      {
        issuer: 'https://elsewhere.example',
      }
    )
    expect(await verify(token)).toBeNull()
  })

  it('rejects an expired token', async () => {
    const verify = createSessionVerifier({ keys: jwks, issuer: ISSUER })
    const token = await sign(backendKeys.privateKey, {}, { expiresIn: '-1m' })
    expect(await verify(token)).toBeNull()
  })

  it('rejects a token without the session claims', async () => {
    const verify = createSessionVerifier({ keys: jwks, issuer: ISSUER })
    const token = await sign(backendKeys.privateKey, { matricule: undefined })
    expect(await verify(token)).toBeNull()
  })

  it('rejects a token signed with a shared secret', async () => {
    const verify = createSessionVerifier({ keys: jwks, issuer: ISSUER })
    const secret = new TextEncoder().encode('a-shared-secret-of-32-characters')
    const token = await new SignJWT({ matricule: 'x', role: 'ROLE_ADMIN' })
      .setProtectedHeader({ alg: 'HS256', kid: 'backend' })
      .setSubject('x')
      .setIssuer(ISSUER)
      .setIssuedAt()
      .setExpirationTime('15m')
      .sign(secret)
    expect(await verify(token)).toBeNull()
  })

  it('rejects a malformed token', async () => {
    const verify = createSessionVerifier({ keys: jwks, issuer: ISSUER })
    expect(await verify('not-a-token')).toBeNull()
  })
})

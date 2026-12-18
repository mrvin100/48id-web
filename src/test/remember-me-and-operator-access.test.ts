// @vitest-environment node
/**
 * "Remember me" decides whether the session outlives the browser, and any
 * signed-in person can reach their own operator teams through the portal.
 */

import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'

const post = vi.fn()
const setCookie = vi.fn()
const deleteCookie = vi.fn()
const cookieValues: Record<string, string> = {}

vi.mock('ky', () => ({
  default: { post: (...args: unknown[]) => post(...args) },
  TimeoutError: class TimeoutError extends Error {},
  HTTPError: class HTTPError extends Error {},
}))
vi.mock('next/headers', () => ({
  cookies: async () => ({
    set: setCookie,
    delete: deleteCookie,
    get: (name: string) =>
      cookieValues[name] ? { value: cookieValues[name] } : undefined,
  }),
}))

const { verify } = vi.hoisted(() => ({ verify: vi.fn() }))
vi.mock('@/lib/auth/session-token', () => ({
  createRemoteSessionVerifier: () => verify,
}))

import { config } from '@/lib/env'
import { POST as login } from '@/app/api/auth/login/route'
import { POST as refresh } from '@/app/api/auth/refresh/route'
import { middleware } from '../../middleware'
import { REMEMBER_COOKIE } from '@/lib/auth/session-cookies'

const tokens = {
  access_token: 'access',
  refresh_token: 'refresh',
  token_type: 'Bearer',
  expires_in: 900,
  requires_password_change: false,
  user: { id: 'u1', matricule: 'K48-B1-1', name: 'Ama', roles: ['STUDENT'] },
}

function loginRequest(body: unknown) {
  return new NextRequest('http://localhost:3000/api/auth/login', {
    method: 'POST',
    body: JSON.stringify(body),
    headers: { 'Content-Type': 'application/json' },
  })
}

function optionsOf(name: string) {
  return setCookie.mock.calls.find(call => call[0] === name)?.[2]
}

beforeEach(() => {
  post.mockReset()
  setCookie.mockReset()
  deleteCookie.mockReset()
  verify.mockReset()
  for (const key of Object.keys(cookieValues)) delete cookieValues[key]
  post.mockReturnValue({ json: async () => tokens })
})

describe('Remember me', () => {
  it('keeps browser-session cookies when it is not ticked', async () => {
    await login(loginRequest({ matricule: 'K48-B1-1', password: 'x' }))

    expect(optionsOf(config.auth.jwtCookieName)).not.toHaveProperty('maxAge')
    expect(optionsOf(config.auth.refreshCookieName)).not.toHaveProperty(
      'maxAge'
    )
    expect(deleteCookie).toHaveBeenCalledWith(REMEMBER_COOKIE)
  })

  it('keeps the session for 7 days when it is ticked', async () => {
    await login(
      loginRequest({ matricule: 'K48-B1-1', password: 'x', rememberMe: true })
    )

    expect(optionsOf(config.auth.refreshCookieName)).toMatchObject({
      maxAge: 60 * 60 * 24 * 7,
      httpOnly: true,
    })
    expect(optionsOf(REMEMBER_COOKIE)).toMatchObject({ maxAge: 604800 })
  })

  it('keeps the choice when the session is refreshed', async () => {
    cookieValues[config.auth.refreshCookieName] = 'refresh'
    await refresh(new NextRequest('http://localhost:3000/api/auth/refresh'))
    expect(optionsOf(config.auth.refreshCookieName)).not.toHaveProperty(
      'maxAge'
    )

    setCookie.mockReset()
    cookieValues[REMEMBER_COOKIE] = '1'
    await refresh(new NextRequest('http://localhost:3000/api/auth/refresh'))
    expect(optionsOf(config.auth.refreshCookieName)).toMatchObject({
      maxAge: 604800,
    })
  })
})

describe('operator teams in the portal', () => {
  function apiRequest(path: string) {
    const req = new NextRequest(`http://localhost:3000${path}`)
    req.cookies.set(config.auth.jwtCookieName, 'token')
    return req
  }

  it('lets a student list and manage their own operator teams', async () => {
    verify.mockResolvedValue({
      sub: 'u1',
      matricule: 'K48-B1-1',
      role: 'STUDENT',
    })

    for (const path of [
      '/api/operator/accounts',
      '/api/operator/accounts/a1/members',
    ]) {
      const res = await middleware(apiRequest(path))
      expect(res.status).not.toBe(403)
    }
  })

  it('still keeps operator tools for operators and admins', async () => {
    verify.mockResolvedValue({
      sub: 'u1',
      matricule: 'K48-B1-1',
      role: 'STUDENT',
    })

    const res = await middleware(
      apiRequest('/api/operator/api-keys?accountId=a1')
    )
    expect(res.status).toBe(403)
  })
})

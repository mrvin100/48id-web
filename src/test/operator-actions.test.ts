import { describe, expect, it } from 'vitest'
import { describeOperatorChange } from '@/lib/operator-actions'

describe('describeOperatorChange', () => {
  it.each([
    ['POST', '/api/v1/operator/api-keys', 'Created the API key'],
    ['PUT', '/api/v1/operator/api-keys/rotate', 'Rotated the API key'],
    ['DELETE', '/api/v1/operator/api-keys', 'Revoked the API key'],
    ['POST', '/api/v1/operator/accounts', 'Created an operator account'],
    ['DELETE', '/api/v1/operator/accounts/a1', 'Deleted the operator account'],
    ['POST', '/api/v1/operator/accounts/a1/invite', 'Invited a member'],
    ['DELETE', '/api/v1/operator/accounts/a1/members/m1', 'Removed a member'],
    ['POST', '/api/v1/operator/sign-in-apps', 'Added a sign-in app'],
    ['PUT', '/api/v1/operator/sign-in-apps/s1', 'Edited a sign-in app'],
    [
      'POST',
      '/api/v1/operator/sign-in-apps/s1/rotate-secret',
      'Rotated a sign-in app secret',
    ],
    [
      'PUT',
      '/api/v1/operator/sign-in-apps/s1/enabled',
      'Turned a sign-in app on or off',
    ],
    ['DELETE', '/api/v1/operator/sign-in-apps/s1', 'Deleted a sign-in app'],
  ])('%s %s reads "%s"', (method, endpoint, label) => {
    expect(describeOperatorChange(method, endpoint)).toBe(label)
  })

  it('returns null for a page read or a missing method', () => {
    expect(describeOperatorChange('GET', '/api/v1/operator/traffic')).toBeNull()
    expect(describeOperatorChange(null, '/api/v1/operator/api-keys')).toBeNull()
  })
})

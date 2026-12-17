import { describe, expect, it } from 'vitest'
import { getNavigationForRole } from '@/lib/navigation'
import { ROUTES } from '@/lib/routes'
import { UserRole } from '@/types/auth.types'

const hrefs = (role: UserRole) => getNavigationForRole(role).map(i => i.href)

describe('admin navigation', () => {
  it('links to the API keys page, which is admin only', () => {
    expect(hrefs(UserRole.ADMIN)).toContain(ROUTES.API_KEYS)
    expect(hrefs(UserRole.STUDENT)).not.toContain(ROUTES.API_KEYS)
    expect(hrefs(UserRole.OPERATOR)).not.toContain(ROUTES.API_KEYS)
  })
})

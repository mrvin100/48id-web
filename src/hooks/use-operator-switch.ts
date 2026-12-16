'use client'

import { useCallback } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { ROUTES } from '@/lib/routes'
import { useAuthStore } from '@/stores/auth-store'
import { useOperatorContext } from '@/stores/operator-store'
import type { MyOperatorAccount } from '@/lib/api/operator'

/**
 * Switches between the student view and an operator account.
 *
 * Entering an account refreshes the JWT first: the backend grants ROLE_OPERATOR
 * when a student joins an account, but the current token only carries it after
 * a refresh, and every /operator/* endpoint requires it.
 *
 * On an operator page (URL carrying accountId) the user stays on the same page
 * with the new account; anywhere else they land on the dashboard.
 * `switchToAccount` resolves to false when the token could not be refreshed.
 */
export function useOperatorSwitch() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const refreshUser = useAuthStore(state => state.refreshUser)
  const selectOperator = useOperatorContext(state => state.selectOperator)
  const clearOperator = useOperatorContext(state => state.clearOperator)

  const switchToAccount = useCallback(
    async (
      account: Pick<MyOperatorAccount, 'id' | 'name' | 'memberRole'>
    ): Promise<boolean> => {
      let tokenRefreshed = false
      try {
        const refreshRes = await fetch('/api/auth/refresh', { method: 'POST' })
        if (refreshRes.ok) {
          await refreshUser()
          tokenRefreshed = true
        }
      } catch {
        // Not blocking: the switch still happens and the caller decides whether to warn.
      }

      selectOperator({
        id: account.id,
        name: account.name,
        role: account.memberRole === 'OWNER' ? 'OWN' : 'COLLABORATOR',
      })

      if (searchParams.has('accountId')) {
        const params = new URLSearchParams(searchParams.toString())
        params.set('accountId', account.id)
        router.push(`${pathname}?${params.toString()}`)
      } else {
        router.push(ROUTES.DASHBOARD)
      }
      return tokenRefreshed
    },
    [pathname, refreshUser, router, searchParams, selectOperator]
  )

  const switchToStudentView = useCallback(() => {
    clearOperator()
    router.push(ROUTES.DASHBOARD)
  }, [clearOperator, router])

  return { switchToAccount, switchToStudentView }
}

/**
 * Profile Hooks
 *
 * Self-service profile update and password change for the signed-in user.
 */

import { useMutation } from '@tanstack/react-query'
import { profileApi } from '@/lib/api/profile'
import { useAuthStore } from '@/stores/auth-store'

export function useUpdateProfile() {
  const setUser = useAuthStore(state => state.setUser)
  return useMutation({
    mutationFn: profileApi.updateProfile,
    onSuccess: updated => {
      const current = useAuthStore.getState().user
      if (current)
        setUser({
          ...current,
          phone: updated.phone,
          specialization: updated.specialization,
        })
    },
  })
}

export function useChangePassword() {
  return useMutation({ mutationFn: profileApi.changePassword })
}

import { useMutation } from '@tanstack/react-query'
import { activationApi } from '@/lib/api/activation'

export function useResetPassword() {
  return useMutation({
    mutationFn: ({
      token,
      newPassword,
    }: {
      token: string
      newPassword: string
    }) => activationApi.resetPassword(token, newPassword),
  })
}

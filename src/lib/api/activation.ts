import ky, { HTTPError } from 'ky'
import { config } from '@/lib/env'

// Public client — no 401 refresh hook (used for unauthenticated endpoints)
const publicApiClient = ky.create({
  prefixUrl: config.frontend.apiBase,
  timeout: config.backend.timeout,
})

export interface ForgotPasswordResponse {
  success: boolean
  message: string
}

export interface ResetPasswordResponse {
  success: boolean
  message: string
}

async function extractMessage(
  err: HTTPError,
  fallback: string
): Promise<never> {
  const body = (await err.response.json().catch(() => ({}))) as Record<
    string,
    unknown
  >
  throw new Error((body.detail ?? body.message ?? fallback) as string)
}

export const activationApi = {
  forgotPassword: async (email: string): Promise<ForgotPasswordResponse> => {
    try {
      return await publicApiClient
        .post('auth/forgot-password', { json: { email } })
        .json<ForgotPasswordResponse>()
    } catch (err) {
      if (err instanceof HTTPError)
        await extractMessage(err, 'Could not send the reset email')
      throw err
    }
  },

  resetPassword: async (
    token: string,
    newPassword: string
  ): Promise<ResetPasswordResponse> => {
    try {
      return await publicApiClient
        .post('auth/reset-password', { json: { token, newPassword } })
        .json<ResetPasswordResponse>()
    } catch (err) {
      if (err instanceof HTTPError)
        await extractMessage(err, 'Password reset failed')
      throw err
    }
  },
}

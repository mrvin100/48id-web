/**
 * Profile API Layer
 *
 * Self-service calls for the signed-in user, through the BFF:
 * PUT /api/me → PUT /me, POST /api/auth/change-password → POST /auth/change-password.
 */

import { apiClient } from './client'

export interface UpdateProfileData {
  phone?: string
  specialization?: string
}

export interface MeResponse {
  id: string
  matricule: string
  email: string
  name: string
  phone?: string
  batch?: string
  specialization?: string
  status: string
  roles: string[]
  profileCompleted: boolean
}

export interface ChangePasswordData {
  currentPassword: string
  newPassword: string
}

export const profileApi = {
  updateProfile: (data: UpdateProfileData): Promise<MeResponse> =>
    apiClient.put('me', { json: data }).json<MeResponse>(),

  changePassword: (data: ChangePasswordData): Promise<void> =>
    apiClient
      .post('auth/change-password', { json: data })
      .then(() => undefined),
}

export default profileApi

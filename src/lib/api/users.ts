/**
 * Users API Layer
 *
 * API functions for user management operations.
 * Handles CRUD operations and data transformations.
 */

import { apiClient } from './client'
import { User } from '@/types/auth.types'

// Request/Response Types
export interface UserFilters {
  /** Part of the matricule, name or email; matched by the backend. */
  search?: string
  status?: string
  batch?: string
  role?: string
  page?: number
  size?: number
  sort?: string
}

export interface BackendUser {
  id: string
  matricule: string
  email: string
  name?: string
  phone?: string
  batch?: string
  specialization?: string
  status: string
  roles?: string[]
  profileCompleted?: boolean
  lastLoginAt?: string
  createdAt: string
  updatedAt: string
  profilePicture?: string
}

export interface BackendPaginatedUsersResponse {
  content: BackendUser[]
  totalElements: number
  totalPages: number
  size: number
  number: number
  first: boolean
  last: boolean
}

export interface PaginatedUsersResponse {
  content: User[]
  totalElements: number
  totalPages: number
  size: number
  number: number
  first: boolean
  last: boolean
}

export interface UpdateUserData {
  name?: string
  email?: string
  phone?: string
  batch?: string
  specialization?: string
}

export interface ChangeRoleData {
  role: string
}

export interface ChangeStatusData {
  status: string
}

// API Functions
/** One person added from the form, with the fields of a CSV row. */
export interface CreateUserData {
  matricule: string
  email: string
  name: string
  phone?: string
  batch: string
  specialization: string
  role: 'STUDENT' | 'ADMIN'
  /** False: no welcome email, 48ID returns the temporary password once. */
  sendEmail?: boolean
}

export interface CreatedUser {
  user: User
  /** Present only when the welcome email was not sent. */
  temporaryPassword?: string
}

export const usersApi = {
  /**
   * Add one person without a CSV file. 48ID sends the welcome email with a
   * temporary password, or returns that password when sendEmail is false.
   */
  createUser: async (data: CreateUserData): Promise<CreatedUser> => {
    const response = await apiClient
      .post('users', { json: data })
      .json<BackendUser & { temporaryPassword?: string }>()
    return {
      user: transformBackendUser(response),
      temporaryPassword: response.temporaryPassword,
    }
  },

  /**
   * Get paginated list of users with optional filters
   */
  getUsers: async (filters?: UserFilters): Promise<PaginatedUsersResponse> => {
    const searchParams = new URLSearchParams()

    if (filters?.status) searchParams.set('status', filters.status)
    if (filters?.batch) searchParams.set('batch', filters.batch)
    if (filters?.role) searchParams.set('role', filters.role)
    if (filters?.search) searchParams.set('search', filters.search)
    if (filters?.page !== undefined)
      searchParams.set('page', filters.page.toString())
    if (filters?.size !== undefined)
      searchParams.set('size', filters.size.toString())
    if (filters?.sort) searchParams.set('sort', filters.sort)

    const response = await apiClient
      .get('users', { searchParams })
      .json<BackendPaginatedUsersResponse>()

    // Transform backend response to frontend format
    return {
      ...response,
      content: response.content?.map(transformBackendUser) ?? [],
    }
  },

  /**
   * Get a specific user by ID
   */
  getUser: async (id: string): Promise<User> => {
    const response = await apiClient.get(`users/${id}`).json<BackendUser>()
    return transformBackendUser(response)
  },

  /**
   * Update user profile information
   */
  updateUser: async (id: string, data: UpdateUserData): Promise<User> => {
    const response = await apiClient
      .put(`users/${id}`, { json: data })
      .json<BackendUser>()
    return transformBackendUser(response)
  },

  /**
   * Change user role
   */
  changeRole: async (id: string, data: ChangeRoleData): Promise<User> => {
    const response = await apiClient
      .put(`users/${id}/role`, { json: data })
      .json<BackendUser>()
    return transformBackendUser(response)
  },

  /**
   * Change user status
   */
  changeStatus: async (id: string, data: ChangeStatusData): Promise<User> => {
    const response = await apiClient
      .put(`users/${id}/status`, { json: data })
      .json<BackendUser>()
    return transformBackendUser(response)
  },

  /**
   * Force password reset for user
   */
  forcePasswordReset: (id: string): Promise<{ message: string }> =>
    apiClient.post(`users/${id}/reset-password`).json<{ message: string }>(),

  /**
   * Soft delete user
   */
  deleteUser: (id: string): Promise<void> =>
    apiClient.delete(`users/${id}`).json<void>(),

  /**
   * Unlock user account
   */
  unlockAccount: (id: string): Promise<void> =>
    apiClient.post(`users/${id}/unlock`).json<void>(),
}

/**
 * Transform backend user data to frontend format
 */
function transformBackendUser(backendUser: BackendUser): User {
  return {
    id: backendUser.id,
    matricule: backendUser.matricule,
    email: backendUser.email,
    name: backendUser.name ?? '',
    phone: backendUser.phone,
    batch: backendUser.batch,
    specialization: backendUser.specialization,
    status: backendUser.status,
    roles: backendUser.roles ?? [],
    profileCompleted: backendUser.profileCompleted ?? false,
    lastLoginAt: backendUser.lastLoginAt,
    createdAt: backendUser.createdAt,
    updatedAt: backendUser.updatedAt,

    // Computed fields for frontend compatibility
    firstName: backendUser.name?.split(' ')[0] || '',
    lastName: backendUser.name?.split(' ').slice(1).join(' ') || '',
    isEmailVerified: backendUser.profileCompleted ?? false,
    profilePicture: backendUser.profilePicture,
  }
}

export default usersApi

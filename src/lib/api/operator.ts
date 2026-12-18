/**
 * Operator API Layer
 * All calls go through BFF routes — never directly to backend.
 */

import { apiClient } from './client'
import {
  toAuditEvent,
  type BackendAuditEvent,
  type PaginatedAuditEventsResponse,
} from './audit'
import type { AuditOutcome } from '@/lib/audit-events'
import type { PaginatedResponse } from '@/types/api.types'

// ── Types ──────────────────────────────────────────────────────────────────

export interface MyOperatorAccount {
  id: string
  name: string
  description?: string
  ownedApiKeyId?: string
  createdAt: string
  memberRole: 'OWNER' | 'COLLABORATOR'
  memberStatus: 'ACTIVE' | 'PENDING'
}

export interface OperatorMember {
  /** membership record id */
  id: string
  /** the 48ID user's UUID — pass this to removeMember */
  userId: string
  matricule?: string
  name?: string
  memberRole: 'OWNER' | 'COLLABORATOR'
  status: 'ACTIVE' | 'PENDING' | 'REMOVED'
  createdAt: string
}

/**
 * A 48ID user who has authenticated externally via this operator account's API key.
 * These are the "consumers" of the operator's platform — NOT account members.
 */
export interface ApiConsumer {
  userId: string
  matricule: string
  email: string
  name?: string
  batch?: string
  status: string
  totalCalls: number
  firstSeen: string
  lastSeen: string
}

export interface PaginatedApiConsumersResponse {
  content: ApiConsumer[]
  totalElements: number
  totalPages: number
  size: number
  number: number
  first: boolean
  last: boolean
}

export interface ApiKeyCall {
  timestamp: string
  ip: string
  endpoint: string
  method: string
  totalInWindow: number
}

export interface MemberAction {
  userId: string
  matricule: string
  action: string
  endpoint: string
  /** HTTP method of the change; absent on entries written before 48ID sent it. */
  method?: string | null
  timestamp: string
}

/** Both lists are paged with the same page and size. */
export interface OperatorTrafficResponse {
  apiKeyCalls: PaginatedResponse<ApiKeyCall>
  memberActions: PaginatedResponse<MemberAction>
  generatedAt: string
}

export interface PageParams {
  page?: number
  size?: number
}

/**
 * Accounts and members are short lists that the switcher, sidebar and member
 * panels need in full, so they are read as one large page.
 */
export const SHORT_LIST_PAGE_SIZE = 100

function pageSearchParams(params?: PageParams, base?: Record<string, string>) {
  const searchParams = new URLSearchParams(base)
  if (params?.page !== undefined)
    searchParams.set('page', params.page.toString())
  if (params?.size !== undefined)
    searchParams.set('size', params.size.toString())
  return searchParams
}

export interface ApiKeyMetadata {
  id: string
  appName: string
  createdAt: string
  lastUsedAt?: string
}

export interface ApiKeyCreatedResponse extends ApiKeyMetadata {
  key: string
}

export interface SignInApp {
  id: string
  name: string
  clientId: string
  redirectUris: string[]
  postLogoutRedirectUris: string[]
  enabled: boolean
  createdAt: string
  updatedAt: string
  secretRotatedAt?: string | null
}

export interface SignInAppInput {
  name: string
  redirectUris: string[]
  postLogoutRedirectUris: string[]
}

export interface SignInAppCreatedResponse {
  app: SignInApp
  clientSecret: string
}

export interface SignInAppSecretResponse {
  clientId: string
  clientSecret: string
  rotatedAt: string
}

// ── API Functions ──────────────────────────────────────────────────────────

export const operatorApi = {
  // Accounts
  getAccounts: (): Promise<MyOperatorAccount[]> =>
    apiClient
      .get('operator/accounts', {
        searchParams: pageSearchParams({ page: 0, size: SHORT_LIST_PAGE_SIZE }),
      })
      .json<PaginatedResponse<MyOperatorAccount>>()
      .then(page => page.content),

  createAccount: (body: {
    name: string
    description?: string
  }): Promise<MyOperatorAccount> =>
    apiClient
      .post('operator/accounts', { json: body })
      .json<MyOperatorAccount>(),

  deleteAccount: (accountId: string): Promise<void> =>
    apiClient.delete(`operator/accounts/${accountId}`).then(() => undefined),

  // Members of an operator account (OWNER + COLLABORATORs)
  getMembers: (accountId: string): Promise<OperatorMember[]> =>
    apiClient
      .get(`operator/accounts/${accountId}/members`, {
        searchParams: pageSearchParams({ page: 0, size: SHORT_LIST_PAGE_SIZE }),
      })
      .json<PaginatedResponse<OperatorMember>>()
      .then(page => page.content),

  inviteMember: (accountId: string, matricule: string): Promise<void> =>
    apiClient
      .post(`operator/accounts/${accountId}/invite`, { json: { matricule } })
      .then(() => undefined),

  removeMember: (accountId: string, memberId: string): Promise<void> =>
    apiClient
      .delete(`operator/accounts/${accountId}/members/${memberId}`)
      .then(() => undefined),

  // Accept operator invite (public — no auth cookie needed)
  acceptOperatorInvite: (token: string): Promise<void> =>
    apiClient
      .post('auth/accept-operator-invite', { json: { token } })
      .then(() => undefined),

  // Users — API consumers who authenticated via this operator's API key
  getUsers: (
    accountId: string,
    params?: { page?: number; size?: number }
  ): Promise<PaginatedApiConsumersResponse> => {
    const searchParams = new URLSearchParams({ accountId })
    if (params?.page !== undefined)
      searchParams.set('page', params.page.toString())
    if (params?.size !== undefined)
      searchParams.set('size', params.size.toString())
    return apiClient
      .get('operator/users', { searchParams })
      .json<PaginatedApiConsumersResponse>()
  },

  // Audit log (account-scoped)
  getAuditLog: (
    accountId: string,
    params?: {
      eventType?: string
      matricule?: string
      status?: AuditOutcome
      dateFrom?: string
      dateTo?: string
      page?: number
      size?: number
    }
  ): Promise<PaginatedAuditEventsResponse> => {
    const searchParams = new URLSearchParams({ accountId })
    if (params?.eventType) searchParams.set('eventType', params.eventType)
    if (params?.matricule) searchParams.set('matricule', params.matricule)
    if (params?.status) searchParams.set('status', params.status)
    if (params?.dateFrom) searchParams.set('from', params.dateFrom)
    if (params?.dateTo) searchParams.set('to', params.dateTo)
    if (params?.page !== undefined)
      searchParams.set('page', params.page.toString())
    if (params?.size !== undefined)
      searchParams.set('size', params.size.toString())
    return apiClient
      .get('operator/audit-log', { searchParams })
      .json<
        Omit<PaginatedAuditEventsResponse, 'content'> & {
          content: BackendAuditEvent[]
        }
      >()
      .then(page => ({ ...page, content: page.content.map(toAuditEvent) }))
  },

  // Traffic (scoped to operator account)
  getTraffic: (
    accountId: string,
    params?: PageParams
  ): Promise<OperatorTrafficResponse> =>
    apiClient
      .get('operator/traffic', {
        searchParams: pageSearchParams(params, { accountId }),
      })
      .json<OperatorTrafficResponse>(),

  // API Keys (account-scoped)
  getApiKey: (accountId: string): Promise<ApiKeyMetadata | null> =>
    apiClient
      .get('operator/api-keys', { searchParams: { accountId } })
      .json<ApiKeyMetadata>()
      .catch(() => null),

  createApiKey: (
    accountId: string,
    body: { applicationName: string; description?: string }
  ): Promise<ApiKeyCreatedResponse> =>
    apiClient
      .post('operator/api-keys', { json: body, searchParams: { accountId } })
      .json<ApiKeyCreatedResponse>(),

  rotateApiKey: (accountId: string): Promise<ApiKeyCreatedResponse> =>
    apiClient
      .put('operator/api-keys/rotate', { searchParams: { accountId } })
      .json<ApiKeyCreatedResponse>(),

  deleteApiKey: (accountId: string): Promise<void> =>
    apiClient
      .delete('operator/api-keys', { searchParams: { accountId } })
      .then(() => undefined),

  // Sign-in apps (OpenID Connect clients of the account)
  getSignInApps: (accountId: string): Promise<SignInApp[]> =>
    apiClient
      .get('operator/sign-in-apps', { searchParams: { accountId } })
      .json<SignInApp[]>(),

  createSignInApp: (
    accountId: string,
    body: SignInAppInput
  ): Promise<SignInAppCreatedResponse> =>
    apiClient
      .post('operator/sign-in-apps', {
        json: body,
        searchParams: { accountId },
      })
      .json<SignInAppCreatedResponse>(),

  updateSignInApp: (
    accountId: string,
    appId: string,
    body: SignInAppInput
  ): Promise<SignInApp> =>
    apiClient
      .put(`operator/sign-in-apps/${appId}`, {
        json: body,
        searchParams: { accountId },
      })
      .json<SignInApp>(),

  rotateSignInAppSecret: (
    accountId: string,
    appId: string
  ): Promise<SignInAppSecretResponse> =>
    apiClient
      .post(`operator/sign-in-apps/${appId}/rotate-secret`, {
        searchParams: { accountId },
      })
      .json<SignInAppSecretResponse>(),

  setSignInAppEnabled: (
    accountId: string,
    appId: string,
    enabled: boolean
  ): Promise<SignInApp> =>
    apiClient
      .put(`operator/sign-in-apps/${appId}/enabled`, {
        json: { enabled },
        searchParams: { accountId },
      })
      .json<SignInApp>(),

  deleteSignInApp: (accountId: string, appId: string): Promise<void> =>
    apiClient
      .delete(`operator/sign-in-apps/${appId}`, { searchParams: { accountId } })
      .then(() => undefined),
}

export default operatorApi

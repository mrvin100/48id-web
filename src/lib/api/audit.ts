/**
 * Audit API Layer
 *
 * API functions for audit log operations.
 * Handles fetching and filtering audit events.
 */

import { apiClient } from './client'
import type { AuditOutcome } from '@/lib/audit-events'

// Types
export interface AuditEvent {
  id: string
  eventType: string
  userId: string
  userName: string
  userMatricule: string
  ipAddress: string
  timestamp: string
  /** SUCCESS, FAILURE or ERROR; missing on entries written before the outcome existed. */
  status?: AuditOutcome
  /** Structured details recorded with the event (admin audit log only). */
  details?: Record<string, unknown> | null
  metadata?: Record<string, unknown>
}

export interface AuditFilters {
  eventType?: string
  userId?: string
  /** Exact matricule, resolved to a user by the backend. */
  matricule?: string
  status?: AuditOutcome
  dateFrom?: string
  dateTo?: string
  page?: number
  size?: number
  sort?: string
}

export interface BackendAuditEvent {
  id: string
  userId: string
  userName?: string
  userMatricule?: string
  action: string
  status?: AuditOutcome | null
  details?: Record<string, unknown> | null
  ipAddress: string
  userAgent: string
  timestamp: string
}

/** Maps a backend audit entry to the shape the audit tables display. */
export function toAuditEvent(event: BackendAuditEvent): AuditEvent {
  return {
    id: event.id,
    eventType: event.action,
    userId: event.userId,
    userName: event.userName || event.userId || 'System',
    userMatricule: event.userMatricule ?? '',
    ipAddress: event.ipAddress,
    timestamp: event.timestamp,
    status: event.status ?? undefined,
    details: event.details ?? null,
    metadata: event.userAgent ? { userAgent: event.userAgent } : undefined,
  }
}

export interface PaginatedAuditEventsResponse {
  content: AuditEvent[]
  totalElements: number
  totalPages: number
  size: number
  number: number
  first: boolean
  last: boolean
}

// API Functions
export const auditApi = {
  /**
   * Get paginated audit log with optional filters
   */
  getAuditLog: async (
    filters?: AuditFilters
  ): Promise<PaginatedAuditEventsResponse> => {
    const searchParams = new URLSearchParams()

    if (filters?.userId) searchParams.set('userId', filters.userId)
    if (filters?.matricule) searchParams.set('matricule', filters.matricule)
    if (filters?.eventType) searchParams.set('eventType', filters.eventType)
    if (filters?.status) searchParams.set('status', filters.status)
    if (filters?.dateFrom) searchParams.set('from', filters.dateFrom)
    if (filters?.dateTo) searchParams.set('to', filters.dateTo)
    if (filters?.page !== undefined)
      searchParams.set('page', filters.page.toString())
    if (filters?.size !== undefined)
      searchParams.set('size', filters.size.toString())
    if (filters?.sort) searchParams.set('sort', filters.sort)

    const response = await apiClient
      .get('admin/audit-log', { searchParams })
      .json<{
        content: BackendAuditEvent[]
        totalElements: number
        totalPages: number
        size: number
        number: number
        first: boolean
        last: boolean
      }>()

    // Transform backend response to frontend format
    return { ...response, content: response.content.map(toAuditEvent) }
  },
}

export default auditApi

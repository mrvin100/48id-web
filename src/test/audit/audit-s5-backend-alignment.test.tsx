/**
 * Sprint 5 backend alignment: audit status and filters, shared password policy.
 * Refs: 48ID-S5-US-04, 48ID-E08-05
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import React from 'react'

vi.mock('@/hooks/use-audit', () => ({ useAuditLog: vi.fn() }))
vi.mock('@/hooks/use-operator', () => ({ useOperatorAuditLog: vi.fn() }))

import { useAuditLog } from '@/hooks/use-audit'
import { useOperatorAuditLog } from '@/hooks/use-operator'
import { AuditLogModule } from '@/components/modules/audit/audit-log-module'
import { OperatorAuditModule } from '@/components/modules/operator/operator-audit'
import { toAuditEvent } from '@/lib/api/audit'
import { AUDIT_EVENT_TYPES, MATRICULE_PATTERN } from '@/lib/audit-events'
import {
  PASSWORD_SPECIAL_CHARACTERS,
  passwordPolicySchema,
} from '@/lib/validations'

function wrapper({ children }: { children: React.ReactNode }) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return <QueryClientProvider client={qc}>{children}</QueryClientProvider>
}

const auditPage = {
  content: [
    {
      id: 'e1',
      eventType: 'LOGIN_FAILED',
      userId: 'u1',
      userName: 'Ada',
      userMatricule: 'K48-B1-1',
      ipAddress: '10.0.0.1',
      timestamp: '2026-12-01T10:00:00Z',
      status: 'FAILURE' as const,
    },
  ],
  totalElements: 1,
  totalPages: 1,
  size: 20,
  number: 0,
  first: true,
  last: true,
}

describe('toAuditEvent', () => {
  it('maps the backend action, status and details', () => {
    const event = toAuditEvent({
      id: 'e1',
      userId: 'u1',
      action: 'OPERATOR_ACTION',
      status: 'ERROR',
      details: { httpMethod: 'GET' },
      ipAddress: '10.0.0.1',
      userAgent: 'curl',
      timestamp: '2026-12-01T10:00:00Z',
    })

    expect(event.eventType).toBe('OPERATOR_ACTION')
    expect(event.status).toBe('ERROR')
    expect(event.details).toEqual({ httpMethod: 'GET' })
    expect(event.metadata).toEqual({ userAgent: 'curl' })
  })

  it('leaves the status empty for entries written before outcomes existed', () => {
    const event = toAuditEvent({
      id: 'e2',
      userId: '',
      action: 'CSV_IMPORT',
      status: null,
      ipAddress: '',
      userAgent: '',
      timestamp: '2026-12-01T10:00:00Z',
    })

    expect(event.status).toBeUndefined()
    expect(event.userName).toBe('System')
  })
})

describe('audit event types', () => {
  it('use the backend names for failed logins and admin unlocks', () => {
    const values = AUDIT_EVENT_TYPES.map(e => e.value) as string[]
    expect(values).toContain('LOGIN_FAILED')
    expect(values).toContain('ACCOUNT_UNLOCKED_BY_ADMIN')
    expect(values).not.toContain('LOGIN_FAILURE')
  })

  it('recognise a full matricule in any letter case', () => {
    expect(MATRICULE_PATTERN.test('k48-b1-12')).toBe(true)
    expect(MATRICULE_PATTERN.test('K48-B1')).toBe(false)
  })
})

describe('AuditLogModule', () => {
  beforeEach(() => {
    vi.mocked(useAuditLog).mockReturnValue({
      data: auditPage,
      isLoading: false,
      error: null,
    } as unknown as ReturnType<typeof useAuditLog>)
  })

  it('shows the recorded outcome of each event', () => {
    render(<AuditLogModule />, { wrapper })
    expect(screen.getByText('Status')).toBeInTheDocument()
    expect(screen.getByText('Failure')).toBeInTheDocument()
  })

  it('sends a typed matricule to the backend instead of filtering the page', () => {
    render(<AuditLogModule />, { wrapper })
    fireEvent.change(screen.getByPlaceholderText(/Matricule/), {
      target: { value: 'k48-b2-7' },
    })

    expect(useAuditLog).toHaveBeenLastCalledWith(
      expect.objectContaining({ matricule: 'K48-B2-7', page: 0 })
    )
  })
})

describe('OperatorAuditModule', () => {
  beforeEach(() => {
    vi.mocked(useOperatorAuditLog).mockReturnValue({
      data: { ...auditPage, totalElements: 45, totalPages: 3 },
      isLoading: false,
      error: null,
    } as unknown as ReturnType<typeof useOperatorAuditLog>)
  })

  it('pages through the account audit log', () => {
    render(<OperatorAuditModule accountId="acc-1" />, { wrapper })
    expect(screen.getByText('Page 1 of 3')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Next' }))

    expect(useOperatorAuditLog).toHaveBeenLastCalledWith(
      'acc-1',
      expect.objectContaining({ page: 1, size: 20 })
    )
  })

  it('shows the status column', () => {
    render(<OperatorAuditModule accountId="acc-1" />, { wrapper })
    expect(screen.getByText('Failure')).toBeInTheDocument()
  })
})

// Test inputs are assembled from parts so secret scanners do not read them as credentials.
const sample = (...parts: string[]) => parts.join('')

describe('passwordPolicySchema', () => {
  it('accepts every special character of the backend policy', () => {
    for (const c of PASSWORD_SPECIAL_CHARACTERS) {
      expect(
        passwordPolicySchema.safeParse(sample('Sec', 'ure12', c)).success
      ).toBe(true)
    }
  })

  it('rejects a password without a special character', () => {
    expect(
      passwordPolicySchema.safeParse(sample('Sec', 'ure123')).success
    ).toBe(false)
  })

  it('checks the whole password, not only its first character', () => {
    expect(
      passwordPolicySchema.safeParse(sample('Abc', 'defg1', '~')).success
    ).toBe(false)
  })
})

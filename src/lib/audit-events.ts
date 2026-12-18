/**
 * Audit event types and outcomes, as written by the 48ID backend
 * (AuditService actions and the AuditOutcome enum). Filters and badges
 * read from here so they always use the backend's exact values.
 */

import { matriculePattern } from '@/lib/validations'

export const AUDIT_EVENT_TYPES = [
  { value: 'LOGIN_SUCCESS', label: 'Login Success' },
  { value: 'LOGIN_FAILED', label: 'Login Failed' },
  { value: 'LOGOUT', label: 'Logout' },
  { value: 'ACCOUNT_ACTIVATED', label: 'Account Activated' },
  { value: 'ACCOUNT_LOCKED', label: 'Account Locked' },
  { value: 'ACCOUNT_UNLOCKED_BY_ADMIN', label: 'Account Unlocked' },
  { value: 'ACCOUNT_SUSPENDED', label: 'Account Suspended' },
  { value: 'ACCOUNT_REACTIVATED', label: 'Account Reactivated' },
  { value: 'PASSWORD_CHANGED', label: 'Password Changed' },
  { value: 'PASSWORD_RESET_REQUESTED', label: 'Password Reset Requested' },
  { value: 'PASSWORD_RESET_COMPLETED', label: 'Password Reset Completed' },
  { value: 'ADMIN_FORCE_PASSWORD_RESET', label: 'Forced Password Reset' },
  { value: 'PROFILE_UPDATED', label: 'Profile Updated' },
  { value: 'ADMIN_USER_UPDATED', label: 'User Updated by Admin' },
  { value: 'ROLE_CHANGED', label: 'Role Changed' },
  { value: 'CSV_IMPORT', label: 'CSV Import' },
  { value: 'USER_CREATED', label: 'User Created' },
  { value: 'API_KEY_CREATED', label: 'API Key Created' },
  { value: 'API_KEY_ROTATED', label: 'API Key Rotated' },
  { value: 'API_KEY_REVOKED', label: 'API Key Revoked' },
  { value: 'API_KEY_USED', label: 'API Key Used' },
  { value: 'OPERATOR_ACTION', label: 'Operator Action' },
  { value: 'OPERATOR_ACCOUNT_CREATED', label: 'Operator Account Created' },
  { value: 'OPERATOR_ACCOUNT_DELETED', label: 'Operator Account Deleted' },
  { value: 'OPERATOR_MEMBER_INVITED', label: 'Operator Member Invited' },
  { value: 'OPERATOR_INVITE_ACCEPTED', label: 'Operator Invite Accepted' },
  { value: 'OPERATOR_MEMBER_REMOVED', label: 'Operator Member Removed' },
  { value: 'OPERATOR_SIGN_IN_APP_CREATED', label: 'Sign-in App Created' },
  { value: 'OPERATOR_SIGN_IN_APP_UPDATED', label: 'Sign-in App Updated' },
  {
    value: 'OPERATOR_SIGN_IN_APP_SECRET_ROTATED',
    label: 'Sign-in App Secret Rotated',
  },
  { value: 'OPERATOR_SIGN_IN_APP_ENABLED', label: 'Sign-in App Enabled' },
  { value: 'OPERATOR_SIGN_IN_APP_DISABLED', label: 'Sign-in App Disabled' },
  { value: 'OPERATOR_SIGN_IN_APP_DELETED', label: 'Sign-in App Deleted' },
] as const

/** Event types an operator sees: actions of the account's own members. */
export const OPERATOR_AUDIT_EVENT_TYPES = AUDIT_EVENT_TYPES.filter(e =>
  [
    'OPERATOR_ACTION',
    'LOGIN_SUCCESS',
    'LOGIN_FAILED',
    'LOGOUT',
    'PASSWORD_CHANGED',
    'PROFILE_UPDATED',
  ].includes(e.value)
)

export type AuditOutcome = 'SUCCESS' | 'FAILURE' | 'ERROR'

export const AUDIT_OUTCOMES: { value: AuditOutcome; label: string }[] = [
  { value: 'SUCCESS', label: 'Success' },
  { value: 'FAILURE', label: 'Failure' },
  { value: 'ERROR', label: 'Error' },
]

/** Matricule format enforced by the backend, e.g. K48-B1-12 (any letter case). */
export const MATRICULE_PATTERN = new RegExp(matriculePattern.source, 'i')

/** Start of the given local day as an ISO instant, for audit `from` filters. */
export function startOfLocalDay(date: Date): string {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  return d.toISOString()
}

/** End of the given local day as an ISO instant, for audit `to` filters. */
export function endOfLocalDay(date: Date): string {
  const d = new Date(date)
  d.setHours(23, 59, 59, 999)
  return d.toISOString()
}

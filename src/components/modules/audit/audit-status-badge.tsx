'use client'

/**
 * Audit Status Badge
 *
 * Shows the outcome the backend recorded for an audit event.
 */

import { Badge } from '@/components/ui/badge'
import type { AuditOutcome } from '@/lib/audit-events'

const statusStyles: Record<AuditOutcome, { label: string; className: string }> =
  {
    SUCCESS: {
      label: 'Success',
      className:
        'bg-green-100 text-green-800 dark:bg-green-900/20 dark:text-green-400',
    },
    FAILURE: {
      label: 'Failure',
      className:
        'bg-orange-100 text-orange-800 dark:bg-orange-900/20 dark:text-orange-400',
    },
    ERROR: {
      label: 'Error',
      className: 'bg-red-100 text-red-800 dark:bg-red-900/20 dark:text-red-400',
    },
  }

export function AuditStatusBadge({ status }: { status?: AuditOutcome }) {
  if (!status) return <span className="text-muted-foreground text-sm">—</span>
  const style = statusStyles[status]
  return (
    <Badge variant="outline" className={style.className}>
      {style.label}
    </Badge>
  )
}

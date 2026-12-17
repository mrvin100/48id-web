'use client'

/**
 * Audit Log Module Component
 *
 * Audit log viewer with filtering and pagination.
 *
 * Requirements: WEB-08-01
 */

import { useState } from 'react'
import { format } from 'date-fns'
import { Calendar as CalendarIcon, Search, X, FileText } from 'lucide-react'
import { PageHeader } from '@/components/global'
import { useAuditLog } from '@/hooks/use-audit'
import { AuditEventBadge } from './audit-event-badge'
import { AuditStatusBadge } from './audit-status-badge'
import { describeOperatorChange } from '@/lib/operator-actions'
import {
  AUDIT_EVENT_TYPES,
  AUDIT_OUTCOMES,
  MATRICULE_PATTERN,
  endOfLocalDay,
  startOfLocalDay,
  type AuditOutcome,
} from '@/lib/audit-events'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
} from '@/components/ui/empty'
import { Calendar } from '@/components/ui/calendar'
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover'
import { cn } from '@/lib/utils'

const PAGE_SIZE = 20

/** What an operator changed, in words, or the method and route when unknown. */
function operatorChangeText(details?: Record<string, unknown> | null) {
  const method =
    typeof details?.httpMethod === 'string' ? details.httpMethod : null
  const endpoint =
    typeof details?.endpoint === 'string' ? details.endpoint : null
  return (
    describeOperatorChange(method, endpoint) ??
    [method, endpoint].filter(Boolean).join(' ')
  )
}

export function AuditLogModule() {
  const [eventType, setEventType] = useState<string>('all')
  const [status, setStatus] = useState<string>('all')
  const [search, setSearch] = useState<string>('')
  const [dateFrom, setDateFrom] = useState<Date | undefined>()
  const [dateTo, setDateTo] = useState<Date | undefined>()
  const [page, setPage] = useState(0)

  // Reset to page 0 when filters change
  const handleEventTypeChange = (value: string) => {
    setEventType(value)
    setPage(0)
  }
  const handleStatusChange = (value: string) => {
    setStatus(value)
    setPage(0)
  }
  const handleSearchChange = (value: string) => {
    setSearch(value)
    setPage(0)
  }
  const handleDateFromChange = (date: Date | undefined) => {
    setDateFrom(date)
    setPage(0)
  }
  const handleDateToChange = (date: Date | undefined) => {
    setDateTo(date)
    setPage(0)
  }

  // A full matricule is filtered by the backend across all pages.
  const matricule = MATRICULE_PATTERN.test(search.trim())
    ? search.trim().toUpperCase()
    : undefined

  const { data, isLoading, error } = useAuditLog({
    eventType: eventType !== 'all' ? eventType : undefined,
    status: status !== 'all' ? (status as AuditOutcome) : undefined,
    matricule,
    dateFrom: dateFrom ? startOfLocalDay(dateFrom) : undefined,
    dateTo: dateTo ? endOfLocalDay(dateTo) : undefined,
    page,
    size: PAGE_SIZE,
  })

  const events = data?.content ?? []
  const totalPages = data?.totalPages ?? 1
  const totalElements = data?.totalElements ?? 0

  // Other text is matched on the current page only (no full-text search on the server).
  const filteredEvents =
    search && !matricule
      ? events.filter(
          e =>
            e.userName?.toLowerCase().includes(search.toLowerCase()) ||
            e.userMatricule?.toLowerCase().includes(search.toLowerCase()) ||
            e.eventType?.toLowerCase().includes(search.toLowerCase()) ||
            e.ipAddress?.toLowerCase().includes(search.toLowerCase())
        )
      : events

  if (error) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Audit Log"
          description="System activity and security events"
        />
        <div className="text-destructive py-8 text-center">
          Failed to load audit log: {error.message}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit Log"
        description="System activity and security events"
      />

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="relative min-w-[200px] flex-1">
          <Search className="text-muted-foreground absolute top-2.5 left-2 h-4 w-4" />
          <Input
            placeholder="Matricule (K48-B1-1) or text on this page..."
            value={search}
            onChange={e => handleSearchChange(e.target.value)}
            className="pl-8"
          />
          {search && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleSearchChange('')}
              className="absolute top-0 right-0 h-full px-3"
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>

        <Select value={eventType} onValueChange={handleEventTypeChange}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter by event type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Events</SelectItem>
            {AUDIT_EVENT_TYPES.map(type => (
              <SelectItem key={type.value} value={type.value}>
                {type.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select value={status} onValueChange={handleStatusChange}>
          <SelectTrigger className="w-[150px]">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            {AUDIT_OUTCOMES.map(outcome => (
              <SelectItem key={outcome.value} value={outcome.value}>
                {outcome.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn(
                'w-[180px] justify-start text-left font-normal',
                !dateFrom && 'text-muted-foreground'
              )}
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {dateFrom ? format(dateFrom, 'PPP') : <span>From Date</span>}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={dateFrom}
              onSelect={handleDateFromChange}
              initialFocus
            />
          </PopoverContent>
        </Popover>

        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn(
                'w-[180px] justify-start text-left font-normal',
                !dateTo && 'text-muted-foreground'
              )}
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {dateTo ? format(dateTo, 'PPP') : <span>To Date</span>}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={dateTo}
              onSelect={handleDateToChange}
              initialFocus
            />
          </PopoverContent>
        </Popover>

        {(dateFrom || dateTo) && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              handleDateFromChange(undefined)
              handleDateToChange(undefined)
            }}
          >
            Clear Dates
          </Button>
        )}
      </div>

      {/* Table */}
      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Event Type</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>User</TableHead>
              <TableHead>IP Address</TableHead>
              <TableHead>Timestamp</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 10 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 5 }).map((__, j) => (
                    <TableCell key={j}>
                      <Skeleton className="h-6 w-28" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : filteredEvents.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="h-32">
                  <Empty>
                    <EmptyHeader>
                      <EmptyMedia variant="icon">
                        <FileText className="h-6 w-6" />
                      </EmptyMedia>
                      <EmptyTitle>No audit events</EmptyTitle>
                      <EmptyDescription>
                        No audit events match your filters
                      </EmptyDescription>
                    </EmptyHeader>
                  </Empty>
                </TableCell>
              </TableRow>
            ) : (
              filteredEvents.map(event => (
                <TableRow key={event.id}>
                  <TableCell>
                    <div className="flex flex-col items-start gap-1">
                      <AuditEventBadge eventType={event.eventType} />
                      {event.eventType === 'OPERATOR_ACTION' && (
                        <span className="text-muted-foreground text-xs">
                          {operatorChangeText(event.details)}
                        </span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <AuditStatusBadge status={event.status} />
                  </TableCell>
                  <TableCell>
                    <div className="flex flex-col">
                      <span className="font-medium">{event.userName}</span>
                      <span className="text-muted-foreground font-mono text-xs">
                        {event.userMatricule}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="font-mono text-sm">
                    {event.ipAddress}
                  </TableCell>
                  <TableCell className="text-sm">
                    {new Date(event.timestamp).toLocaleString()}
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      {/* Pagination */}
      {!isLoading && (
        <div className="flex items-center justify-between">
          <p className="text-muted-foreground text-sm">
            {totalElements > 0
              ? `Showing ${page * PAGE_SIZE + 1}–${Math.min((page + 1) * PAGE_SIZE, totalElements)} of ${totalElements} events`
              : '0 events'}
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={page === 0}
              onClick={() => setPage(p => Math.max(0, p - 1))}
            >
              Previous
            </Button>
            <span className="text-muted-foreground text-sm">
              Page {page + 1} of {totalPages}
            </span>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= totalPages - 1}
              onClick={() => setPage(p => Math.min(totalPages - 1, p + 1))}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}

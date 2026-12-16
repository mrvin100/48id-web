'use client'

import { useState } from 'react'
import { format } from 'date-fns'
import { Calendar as CalendarIcon, Search, X, FileText } from 'lucide-react'
import { PageHeader } from '@/components/global'
import { useOperatorAuditLog } from '@/hooks/use-operator'
import { AuditEventBadge } from '@/components/modules/audit/audit-event-badge'
import { AuditStatusBadge } from '@/components/modules/audit/audit-status-badge'
import {
  AUDIT_OUTCOMES,
  MATRICULE_PATTERN,
  endOfLocalDay,
  startOfLocalDay,
  OPERATOR_AUDIT_EVENT_TYPES,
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

export function OperatorAuditModule({ accountId }: { accountId: string }) {
  const [eventType, setEventType] = useState('all')
  const [status, setStatus] = useState('all')
  const [search, setSearch] = useState('')
  const [dateFrom, setDateFrom] = useState<Date | undefined>()
  const [dateTo, setDateTo] = useState<Date | undefined>()
  const [page, setPage] = useState(0)

  // Any filter change starts again from the first page.
  const withReset =
    <T,>(setter: (value: T) => void) =>
    (value: T) => {
      setter(value)
      setPage(0)
    }

  // A full matricule is filtered by the backend across all pages.
  const matricule = MATRICULE_PATTERN.test(search.trim())
    ? search.trim().toUpperCase()
    : undefined

  const { data, isLoading, error } = useOperatorAuditLog(accountId, {
    eventType: eventType !== 'all' ? eventType : undefined,
    status: status !== 'all' ? (status as AuditOutcome) : undefined,
    matricule,
    dateFrom: dateFrom ? startOfLocalDay(dateFrom) : undefined,
    dateTo: dateTo ? endOfLocalDay(dateTo) : undefined,
    page,
    size: PAGE_SIZE,
  })

  const totalPages = Math.max(data?.totalPages ?? 1, 1)
  const totalElements = data?.totalElements ?? 0
  const query = search.toLowerCase()
  const events = (data?.content ?? []).filter(e =>
    search && !matricule
      ? e.userName?.toLowerCase().includes(query) ||
        e.userMatricule?.toLowerCase().includes(query)
      : true
  )

  if (error)
    return (
      <div className="space-y-6">
        <PageHeader
          title="Audit Log"
          description="Account activity and events"
        />
        <div className="text-destructive py-8 text-center">
          Failed to load audit log: {error.message}
        </div>
      </div>
    )

  return (
    <div className="space-y-6">
      <PageHeader
        title="Audit Log"
        description="Account activity and security events"
      />
      <div className="flex flex-wrap items-center gap-4">
        <div className="relative min-w-[200px] flex-1">
          <Search className="text-muted-foreground absolute top-2.5 left-2 h-4 w-4" />
          <Input
            placeholder="Matricule (K48-B1-1) or name on this page..."
            value={search}
            onChange={e => withReset(setSearch)(e.target.value)}
            className="pl-8"
          />
          {search && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => withReset(setSearch)('')}
              className="absolute top-0 right-0 h-full px-3"
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>
        <Select value={eventType} onValueChange={withReset(setEventType)}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder="Filter by event type" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Events</SelectItem>
            {OPERATOR_AUDIT_EVENT_TYPES.map(type => (
              <SelectItem key={type.value} value={type.value}>
                {type.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={withReset(setStatus)}>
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
                'w-[160px] justify-start text-left font-normal',
                !dateFrom && 'text-muted-foreground'
              )}
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {dateFrom ? format(dateFrom, 'PPP') : 'From Date'}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={dateFrom}
              onSelect={withReset(setDateFrom)}
              initialFocus
            />
          </PopoverContent>
        </Popover>
        <Popover>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className={cn(
                'w-[160px] justify-start text-left font-normal',
                !dateTo && 'text-muted-foreground'
              )}
            >
              <CalendarIcon className="mr-2 h-4 w-4" />
              {dateTo ? format(dateTo, 'PPP') : 'To Date'}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-0" align="start">
            <Calendar
              mode="single"
              selected={dateTo}
              onSelect={withReset(setDateTo)}
              initialFocus
            />
          </PopoverContent>
        </Popover>
        {(dateFrom || dateTo) && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setDateFrom(undefined)
              setDateTo(undefined)
              setPage(0)
            }}
          >
            Clear Dates
          </Button>
        )}
      </div>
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
              Array.from({ length: 8 }).map((_, i) => (
                <TableRow key={i}>
                  {Array.from({ length: 5 }).map((__, j) => (
                    <TableCell key={j}>
                      <Skeleton className="h-5 w-24" />
                    </TableCell>
                  ))}
                </TableRow>
              ))
            ) : events.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="h-32">
                  <Empty>
                    <EmptyHeader>
                      <EmptyMedia variant="icon">
                        <FileText className="h-6 w-6" />
                      </EmptyMedia>
                      <EmptyTitle>No audit events</EmptyTitle>
                      <EmptyDescription>
                        No audit events match your filters.
                      </EmptyDescription>
                    </EmptyHeader>
                  </Empty>
                </TableCell>
              </TableRow>
            ) : (
              events.map(event => (
                <TableRow key={event.id}>
                  <TableCell>
                    <AuditEventBadge eventType={event.eventType} />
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

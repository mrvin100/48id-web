'use client'

/**
 * Operator Traffic Table
 *
 * Displays API key calls and the changes members made to the operator's account.
 * Both lists are paged together by the backend (same page and size).
 * WEB-S4-FE-08
 */

import { useState } from 'react'
import { Activity } from 'lucide-react'
import { PageHeader } from '@/components/global'
import { useOperatorTraffic } from '@/hooks/use-operator'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { describeOperatorChange } from '@/lib/operator-actions'
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
} from '@/components/ui/empty'

export function TrafficTable({ accountId }: { accountId: string }) {
  const [page, setPage] = useState(0)
  const { data, isLoading, error } = useOperatorTraffic(accountId, page)
  const apiKeyCalls = data?.apiKeyCalls?.content ?? []
  const memberActions = data?.memberActions?.content ?? []
  const totalPages = Math.max(
    data?.apiKeyCalls?.totalPages ?? 0,
    data?.memberActions?.totalPages ?? 0,
    1
  )

  if (error) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Traffic"
          description="API key calls and member actions"
        />
        <div className="text-destructive py-8 text-center">
          Failed to load traffic data: {error.message}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Traffic"
        description="Calls your application made with its API key, and changes your team made to this account"
      />

      {/* API Key Calls */}
      <section className="space-y-3">
        <div className="space-y-1">
          <h2 className="text-base font-semibold">API Key Calls</h2>
          <p className="text-muted-foreground text-sm">
            Each call your application made to 48ID with this account&apos;s API
            key.
          </p>
        </div>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Timestamp</TableHead>
                <TableHead>IP</TableHead>
                <TableHead>Endpoint</TableHead>
                <TableHead>Method</TableHead>
                <TableHead>Calls in Window</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 5 }).map((__, j) => (
                      <TableCell key={j}>
                        <Skeleton className="h-5 w-24" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : !apiKeyCalls.length ? (
                <TableRow>
                  <TableCell colSpan={5} className="h-24">
                    <Empty>
                      <EmptyHeader>
                        <EmptyMedia variant="icon">
                          <Activity className="h-6 w-6" />
                        </EmptyMedia>
                        <EmptyTitle>No API key calls yet</EmptyTitle>
                        <EmptyDescription>
                          API calls will appear here once your key is used.
                        </EmptyDescription>
                      </EmptyHeader>
                    </Empty>
                  </TableCell>
                </TableRow>
              ) : (
                apiKeyCalls.map((call, i) => (
                  <TableRow key={i}>
                    <TableCell className="text-sm">
                      {new Date(call.timestamp).toLocaleString()}
                    </TableCell>
                    <TableCell className="font-mono text-sm">
                      {call.ip}
                    </TableCell>
                    <TableCell className="font-mono text-sm">
                      {call.endpoint}
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{call.method}</Badge>
                    </TableCell>
                    <TableCell className="text-sm">
                      {call.totalInWindow}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </section>

      {/* Team changes */}
      <section className="space-y-3">
        <div className="space-y-1">
          <h2 className="text-base font-semibold">Team Changes</h2>
          <p className="text-muted-foreground text-sm">
            Changes members made to this account, such as the API key or the
            team. Page visits are not listed.
          </p>
        </div>
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Matricule</TableHead>
                <TableHead>Change</TableHead>
                <TableHead>Endpoint</TableHead>
                <TableHead>Timestamp</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    {Array.from({ length: 4 }).map((__, j) => (
                      <TableCell key={j}>
                        <Skeleton className="h-5 w-24" />
                      </TableCell>
                    ))}
                  </TableRow>
                ))
              ) : !memberActions.length ? (
                <TableRow>
                  <TableCell colSpan={4} className="h-24">
                    <Empty>
                      <EmptyHeader>
                        <EmptyMedia variant="icon">
                          <Activity className="h-6 w-6" />
                        </EmptyMedia>
                        <EmptyTitle>No team changes yet</EmptyTitle>
                        <EmptyDescription>
                          Changes to the API key or the team will appear here.
                        </EmptyDescription>
                      </EmptyHeader>
                    </Empty>
                  </TableCell>
                </TableRow>
              ) : (
                memberActions.map((action, i) => (
                  <TableRow key={i}>
                    <TableCell className="font-mono text-sm">
                      {action.matricule}
                    </TableCell>
                    <TableCell>
                      {describeOperatorChange(
                        action.method,
                        action.endpoint
                      ) ?? <Badge variant="secondary">{action.action}</Badge>}
                    </TableCell>
                    <TableCell className="font-mono text-sm">
                      {action.endpoint}
                    </TableCell>
                    <TableCell className="text-sm">
                      {new Date(action.timestamp).toLocaleString()}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>
      </section>

      {!isLoading && totalPages > 1 && (
        <div className="flex items-center justify-end gap-2">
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
      )}
    </div>
  )
}

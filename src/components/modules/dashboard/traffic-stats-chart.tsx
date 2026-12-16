'use client'

/**
 * Traffic Stats Chart
 *
 * API calls over time and the most active operators, for one granularity.
 * Data: GET /api/dashboard/traffic/stats → GET /admin/traffic/stats (48ID-S5-US-03)
 */

import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import { useTrafficStats } from '@/hooks/use-dashboard'
import type { TrafficGranularity } from '@/lib/api/dashboard'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

const chartConfig = {
  count: { label: 'API calls', color: '#2563eb' },
} satisfies ChartConfig

const GRANULARITIES: { value: TrafficGranularity; label: string }[] = [
  { value: 'HOUR', label: 'Last 24 hours' },
  { value: 'DAY', label: 'Last 30 days' },
  { value: 'WEEK', label: 'Last 12 weeks' },
  { value: 'MONTH', label: 'Last 12 months' },
]

const TOP_OPERATORS = 5

/** Buckets are UTC instants; label them in UTC so they match the backend grouping. */
export function formatBucket(
  bucket: string,
  granularity: TrafficGranularity
): string {
  const options: Intl.DateTimeFormatOptions =
    granularity === 'HOUR'
      ? {
          hour: '2-digit',
          minute: '2-digit',
          hourCycle: 'h23',
          timeZone: 'UTC',
        }
      : granularity === 'MONTH'
        ? { month: 'short', year: 'numeric', timeZone: 'UTC' }
        : { day: 'numeric', month: 'short', timeZone: 'UTC' }
  return new Intl.DateTimeFormat('en-US', options).format(new Date(bucket))
}

export function TrafficStatsChart() {
  const [granularity, setGranularity] = useState<TrafficGranularity>('DAY')
  const { data, isLoading, error } = useTrafficStats(granularity)

  const points = (data?.callsOverTime ?? []).map(point => ({
    label: formatBucket(point.bucket, granularity),
    count: point.count,
  }))
  const topOperators = (data?.activityByOperator ?? []).slice(0, TOP_OPERATORS)

  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card className="lg:col-span-2">
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle className="text-base">API calls over time</CardTitle>
          <Select
            value={granularity}
            onValueChange={value => setGranularity(value as TrafficGranularity)}
          >
            <SelectTrigger className="w-[160px]" aria-label="Time window">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {GRANULARITIES.map(option => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </CardHeader>
        <CardContent>
          {error ? (
            <p className="text-destructive text-sm">
              Failed to load traffic stats: {error.message}
            </p>
          ) : isLoading ? (
            <Skeleton className="h-[260px] w-full" />
          ) : points.length === 0 ? (
            <p className="text-muted-foreground py-24 text-center text-sm">
              No API calls in this window.
            </p>
          ) : (
            <ChartContainer config={chartConfig} className="h-[260px] w-full">
              <BarChart data={points}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="label" />
                <YAxis allowDecimals={false} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="count" fill="var(--color-count)" radius={4} />
              </BarChart>
            </ChartContainer>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Most active operators</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <Skeleton className="h-[200px] w-full" />
          ) : topOperators.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              No operator actions in this window.
            </p>
          ) : (
            <ul className="space-y-3">
              {topOperators.map(operator => (
                <li
                  key={operator.userId}
                  className="flex items-center justify-between text-sm"
                >
                  <span className="font-mono">
                    {operator.matricule ?? operator.userId}
                  </span>
                  <span className="font-medium">
                    {operator.count.toLocaleString()}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

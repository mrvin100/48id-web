/**
 * Admin traffic stats chart (48ID-S5-US-03).
 */

import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import React from 'react'

vi.mock('@/hooks/use-dashboard', () => ({ useTrafficStats: vi.fn() }))

import { useTrafficStats } from '@/hooks/use-dashboard'
import {
  TrafficStatsChart,
  formatBucket,
} from '@/components/modules/dashboard/traffic-stats-chart'

function mockStats(data: unknown) {
  vi.mocked(useTrafficStats).mockReturnValue({
    data,
    isLoading: false,
    error: null,
  } as unknown as ReturnType<typeof useTrafficStats>)
}

describe('formatBucket', () => {
  it('labels buckets in UTC', () => {
    expect(formatBucket('2026-12-01T00:00:00Z', 'DAY')).toBe('Dec 1')
    expect(formatBucket('2026-12-01T00:00:00Z', 'MONTH')).toBe('Dec 2026')
    expect(formatBucket('2026-12-01T13:00:00Z', 'HOUR')).toBe('13:00')
  })
})

describe('TrafficStatsChart', () => {
  it('asks for the last 30 days by default', () => {
    mockStats(undefined)
    render(<TrafficStatsChart />)
    expect(useTrafficStats).toHaveBeenCalledWith('DAY')
  })

  it('shows empty states when the window has no traffic', () => {
    mockStats({
      granularity: 'DAY',
      from: '2026-11-01T00:00:00Z',
      to: '2026-12-01T00:00:00Z',
      callsOverTime: [],
      activityByOperator: [],
    })
    render(<TrafficStatsChart />)
    expect(screen.getByText('No API calls in this window.')).toBeInTheDocument()
    expect(
      screen.getByText('No operator actions in this window.')
    ).toBeInTheDocument()
  })

  it('lists the most active operators by matricule', () => {
    mockStats({
      granularity: 'DAY',
      from: '2026-11-01T00:00:00Z',
      to: '2026-12-01T00:00:00Z',
      callsOverTime: [{ bucket: '2026-11-20T00:00:00Z', count: 3 }],
      activityByOperator: [
        { userId: 'u1', matricule: 'K48-B1-1', count: 12 },
        { userId: 'u2', matricule: null, count: 4 },
      ],
    })
    render(<TrafficStatsChart />)
    expect(screen.getByText('K48-B1-1')).toBeInTheDocument()
    expect(screen.getByText('12')).toBeInTheDocument()
    expect(screen.getByText('u2')).toBeInTheDocument()
  })
})

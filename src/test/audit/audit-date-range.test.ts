/**
 * Audit date filters follow the user's local day (48ID-S5-US-04).
 */

import { describe, it, expect } from 'vitest'
import { endOfLocalDay, startOfLocalDay } from '@/lib/audit-events'
import { forwardDateRange } from '@/lib/bff/date-range'

describe('local day boundaries', () => {
  it('covers the whole local day picked in the calendar', () => {
    const picked = new Date(2026, 11, 16, 15, 30)
    const from = new Date(startOfLocalDay(picked))
    const to = new Date(endOfLocalDay(picked))
    expect(from.getDate()).toBe(16)
    expect(from.getHours()).toBe(0)
    expect(to.getDate()).toBe(16)
    expect(to.getHours()).toBe(23)
    expect(to.getTime() - from.getTime()).toBe(24 * 60 * 60 * 1000 - 1)
  })
})

describe('forwardDateRange', () => {
  it('passes ISO instants through unchanged', () => {
    const source = new URLSearchParams({
      from: '2026-12-15T23:00:00.000Z',
      to: '2026-12-16T22:59:59.999Z',
    })
    const target = forwardDateRange(source, new URLSearchParams())
    expect(target.get('from')).toBe('2026-12-15T23:00:00.000Z')
    expect(target.get('to')).toBe('2026-12-16T22:59:59.999Z')
  })

  it('still reads a bare day as a UTC day', () => {
    const source = new URLSearchParams({ from: '2026-12-16', to: '2026-12-16' })
    const target = forwardDateRange(source, new URLSearchParams())
    expect(target.get('from')).toBe('2026-12-16T00:00:00Z')
    expect(target.get('to')).toBe('2026-12-16T23:59:59Z')
  })

  it('drops values that are not dates', () => {
    const source = new URLSearchParams({ from: 'yesterday', to: '1&x=2' })
    const target = forwardDateRange(source, new URLSearchParams())
    expect(target.has('from')).toBe(false)
    expect(target.has('to')).toBe(false)
  })
})

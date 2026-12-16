const DAY = /^\d{4}-\d{2}-\d{2}$/
const INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,9})?Z$/

/**
 * Copies the audit `from` / `to` filters onto the backend query string.
 * The UI sends ISO instants for the start and end of the user's local day,
 * so the filter matches what the person sees on screen. A bare yyyy-MM-dd
 * is still read as a UTC day for older callers.
 */
export function forwardDateRange(
  source: URLSearchParams,
  target: URLSearchParams
): URLSearchParams {
  const from = source.get('from')
  const to = source.get('to')
  if (from && INSTANT.test(from)) target.set('from', from)
  else if (from && DAY.test(from)) target.set('from', `${from}T00:00:00Z`)
  if (to && INSTANT.test(to)) target.set('to', to)
  else if (to && DAY.test(to)) target.set('to', `${to}T23:59:59Z`)
  return target
}

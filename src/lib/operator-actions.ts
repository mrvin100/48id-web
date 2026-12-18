/**
 * Plain words for the changes an operator makes to an operator account.
 *
 * 48ID records these as OPERATOR_ACTION with the route and HTTP method of the
 * call (POST, PUT, PATCH or DELETE on /operator/ routes). The same route can
 * mean two things, such as creating or revoking the API key, so both are read.
 */

const CHANGES: { method: string; pattern: RegExp; label: string }[] = [
  {
    method: 'POST',
    pattern: /\/operator\/api-keys$/,
    label: 'Created the API key',
  },
  {
    method: 'PUT',
    pattern: /\/operator\/api-keys\/rotate$/,
    label: 'Rotated the API key',
  },
  {
    method: 'DELETE',
    pattern: /\/operator\/api-keys$/,
    label: 'Revoked the API key',
  },
  {
    method: 'POST',
    pattern: /\/operator\/sign-in-apps$/,
    label: 'Added a sign-in app',
  },
  {
    method: 'PUT',
    pattern: /\/operator\/sign-in-apps\/[^/]+$/,
    label: 'Edited a sign-in app',
  },
  {
    method: 'POST',
    pattern: /\/operator\/sign-in-apps\/[^/]+\/rotate-secret$/,
    label: 'Rotated a sign-in app secret',
  },
  {
    method: 'PUT',
    pattern: /\/operator\/sign-in-apps\/[^/]+\/enabled$/,
    label: 'Turned a sign-in app on or off',
  },
  {
    method: 'DELETE',
    pattern: /\/operator\/sign-in-apps\/[^/]+$/,
    label: 'Deleted a sign-in app',
  },
  {
    method: 'POST',
    pattern: /\/operator\/accounts$/,
    label: 'Created an operator account',
  },
  {
    method: 'DELETE',
    pattern: /\/operator\/accounts\/[^/]+$/,
    label: 'Deleted the operator account',
  },
  {
    method: 'POST',
    pattern: /\/operator\/accounts\/[^/]+\/invite$/,
    label: 'Invited a member',
  },
  {
    method: 'DELETE',
    pattern: /\/operator\/accounts\/[^/]+\/members\/[^/]+$/,
    label: 'Removed a member',
  },
]

/**
 * What the member did, such as "Rotated the API key", or null when the call is
 * not one of the known changes (older entries recorded page reads too).
 */
export function describeOperatorChange(
  method: string | null | undefined,
  endpoint: string | null | undefined
): string | null {
  if (!method || !endpoint) return null
  const [path = ''] = endpoint.split('?')
  const route = path.replace(/\/+$/, '')
  const verb = method.toUpperCase()
  return (
    CHANGES.find(change => change.method === verb && change.pattern.test(route))
      ?.label ?? null
  )
}

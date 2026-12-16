/**
 * Copies the Spring Data paging parameters (page, size, sort) from an incoming
 * BFF request onto the backend query string, so list routes stay pageable.
 */
export function forwardPagingParams(
  source: URLSearchParams,
  target: URLSearchParams = new URLSearchParams()
): URLSearchParams {
  for (const key of ['page', 'size']) {
    const value = source.get(key)
    if (value !== null && /^\d+$/.test(value)) target.set(key, value)
  }
  return target
}

/** Builds `url?query`, leaving the URL unchanged when there is no query. */
export function withQuery(url: string, params: URLSearchParams): string {
  const query = params.toString()
  return query ? `${url}?${query}` : url
}

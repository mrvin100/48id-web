import type { MetadataRoute } from 'next'
import { SITE_URL } from '@/lib/env'

/**
 * Only the home page and the sign-in pages are public. The dashboard, the
 * BFF routes and the one-time links (activation, reset, invitations) stay
 * out of search engines.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: [
          '/api/',
          '/dashboard',
          '/activate-account',
          '/reset-password',
          '/accept-operator-invite',
          '/operator-invite',
          '/access-denied',
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  }
}

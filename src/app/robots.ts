import type { MetadataRoute } from 'next'

/**
 * Only the real production domain is allowed into search results.
 *
 * Railway gives every deployment a permanent *.up.railway.app address, and
 * that address keeps serving the site after a custom domain is attached.
 * Left indexable, Google can discover the temporary address first and treat
 * it as the canonical site — which is slow and painful to unwind later.
 *
 * The decision is derived from NEXT_PUBLIC_APP_URL rather than a separate
 * flag, so there is nothing to remember: point the app at the real domain
 * and indexing switches itself on.
 */

// Hosts that hand out throwaway addresses. A site served from one of these
// is a preview, never the canonical home of the brand.
const PREVIEW_HOSTS = [
  '.up.railway.app',
  '.vercel.app',
  '.ngrok-free.app',
  '.ngrok-free.dev',
  '.ngrok.app',
  '.ngrok.io',
]

// Sections that should never appear in search results: they are either
// behind a login, or a step in someone's live order.
const PRIVATE_PATHS = [
  '/admin',
  '/dashboard',
  '/staff',
  '/checkout',
  '/api',
  '/sign-in',
  '/sign-up',
]

function isCanonicalSite(appUrl: string): boolean {
  let url: URL
  try {
    url = new URL(appUrl)
  } catch {
    // An unparseable value means the deployment is misconfigured. Staying
    // out of the index is the safer failure.
    return false
  }

  if (url.protocol !== 'https:') return false

  const host = url.hostname.toLowerCase()
  if (host === 'localhost' || host === '127.0.0.1') return false

  return !PREVIEW_HOSTS.some((suffix) => host.endsWith(suffix))
}

export default function robots(): MetadataRoute.Robots {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'

  if (!isCanonicalSite(appUrl)) {
    return { rules: { userAgent: '*', disallow: '/' } }
  }

  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: PRIVATE_PATHS.map((path) => `${path}/`),
    },
  }
}

import 'server-only'
import { headers } from 'next/headers'

/**
 * The externally reachable base URL for this request.
 *
 * Resolved from the incoming request rather than configuration, so a tunnel
 * whose hostname changes on every restart — or a preview deployment on an
 * unpredictable domain — produces correct links without anyone editing
 * `.env.local`.
 *
 * Falls back to `NEXT_PUBLIC_APP_URL`, then localhost, for code paths that run
 * outside a request (scripts, cron, tests).
 *
 * `x-forwarded-*` is only trusted because Next sets it from the platform proxy;
 * these values shape outbound links, never authorisation.
 */
export async function resolvePublicUrl(): Promise<string> {
  try {
    const h = await headers()

    // ngrok and most proxies forward the original host here; `host` alone
    // would be the local one.
    const host = h.get('x-forwarded-host') ?? h.get('host')

    if (host) {
      // Tunnels terminate TLS, so the app itself sees http.
      const proto =
        h.get('x-forwarded-proto') ??
        (host.startsWith('localhost') || host.startsWith('127.0.0.1')
          ? 'http'
          : 'https')

      return `${proto}://${host}`
    }
  } catch {
    // headers() throws outside a request scope — fall through.
  }

  return process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'
}

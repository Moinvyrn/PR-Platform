import 'server-only'
import { eq, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { platformSettings } from '@/lib/db/schema'

/**
 * Live USD/NGN conversion, for display only.
 *
 * The rate is cached in `platform_settings` (not in-memory) so it survives
 * serverless cold starts, and is only refetched when stale — a free FX API
 * that updates once a day doesn't need hitting on every page render.
 */

const STALE_AFTER_MS = 12 * 60 * 60 * 1000 // 12 hours
const RATE_API = 'https://open.er-api.com/v6/latest/USD'

export type ExchangeRateInfo = { rate: number | null; updatedAt: Date | null }

/**
 * NGN per 1 USD, plus when it was last refreshed. `rate` is null if no rate
 * has ever been fetched successfully (a brand-new environment with no
 * network access yet, for instance). Callers should hide the USD line
 * entirely when it's null rather than show a wrong number.
 */
export async function getExchangeRateInfo(): Promise<ExchangeRateInfo> {
  const [row] = await db
    .select({
      rate: platformSettings.usdToNgnRate,
      updatedAt: platformSettings.usdToNgnRateUpdatedAt,
    })
    .from(platformSettings)
    .where(eq(platformSettings.id, 1))
    .limit(1)

  const isStale =
    !row?.updatedAt || Date.now() - row.updatedAt.getTime() > STALE_AFTER_MS

  if (!isStale && row?.rate) return { rate: row.rate, updatedAt: row.updatedAt }

  const fresh = await fetchRate()
  if (fresh) {
    const updatedAt = new Date()
    await saveRate(fresh, updatedAt)
    return { rate: fresh, updatedAt }
  }

  // API unreachable — a stale rate is still more useful than none.
  return { rate: row?.rate ?? null, updatedAt: row?.updatedAt ?? null }
}

/** NGN per 1 USD — convenience wrapper for callers that only need the number. */
export async function getUsdToNgnRate(): Promise<number | null> {
  const { rate } = await getExchangeRateInfo()
  return rate
}

async function fetchRate(): Promise<number | null> {
  try {
    const response = await fetch(RATE_API, { cache: 'no-store' })
    const payload = (await response.json()) as {
      result?: string
      rates?: { NGN?: number }
    }
    if (!response.ok || payload.result !== 'success' || !payload.rates?.NGN) {
      return null
    }
    return payload.rates.NGN
  } catch (error) {
    console.error('[exchange-rate] fetch failed', error)
    return null
  }
}

async function saveRate(rate: number, updatedAt: Date): Promise<void> {
  await db
    .insert(platformSettings)
    .values({ id: 1, usdToNgnRate: rate, usdToNgnRateUpdatedAt: updatedAt })
    .onConflictDoUpdate({
      target: platformSettings.id,
      set: {
        usdToNgnRate: sql`excluded.usd_to_ngn_rate`,
        usdToNgnRateUpdatedAt: sql`excluded.usd_to_ngn_rate_updated_at`,
      },
    })
}

/** Convert a NGN amount (in kobo) to its USD equivalent (in cents). */
export function ngnCentsToUsdCents(ngnCents: number, rate: number): number {
  return Math.round(ngnCents / rate)
}

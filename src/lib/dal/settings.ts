import 'server-only'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { platformSettings } from '@/lib/db/schema'

export type PlatformSettings = {
  paystackEnabled: boolean
  flutterwaveEnabled: boolean
  bankTransferEnabled: boolean
  whatsappNumber: string | null
}

/** Falls back to these when no settings row has been saved yet — the app must
 *  never fail to render just because an admin hasn't visited Settings. */
const DEFAULT_SETTINGS: PlatformSettings = {
  paystackEnabled: true,
  flutterwaveEnabled: false,
  bankTransferEnabled: true,
  whatsappNumber: null,
}

/** Reads the singleton settings row (id 1). Degrades to defaults if absent. */
export async function getPlatformSettings(): Promise<PlatformSettings> {
  const rows = await db
    .select({
      paystackEnabled: platformSettings.paystackEnabled,
      flutterwaveEnabled: platformSettings.flutterwaveEnabled,
      bankTransferEnabled: platformSettings.bankTransferEnabled,
      whatsappNumber: platformSettings.whatsappNumber,
    })
    .from(platformSettings)
    .where(eq(platformSettings.id, 1))
    .limit(1)

  return rows[0] ?? DEFAULT_SETTINGS
}

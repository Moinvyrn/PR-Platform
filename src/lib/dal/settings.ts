import 'server-only'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { platformSettings } from '@/lib/db/schema'

export type PlatformSettings = {
  paystackEnabled: boolean
  flutterwaveEnabled: boolean
  bankTransferEnabled: boolean
  whatsappNumber: string | null
  bankName: string | null
  bankAccountName: string | null
  bankAccountNumber: string | null
  /** Public keys are safe to expose — they are meant for the browser. */
  paystackPublicKey: string | null
  flutterwavePublicKey: string | null
  /** Presence flags, so the admin form can show "Saved" without the secret
   *  itself ever leaving the server. */
  hasPaystackSecret: boolean
  hasFlutterwaveSecret: boolean
  hasFlutterwaveWebhookSecret: boolean
}

/** Falls back to these when no settings row has been saved yet — the app must
 *  never fail to render just because an admin hasn't visited Settings. */
const DEFAULT_SETTINGS: PlatformSettings = {
  paystackEnabled: true,
  flutterwaveEnabled: false,
  bankTransferEnabled: true,
  whatsappNumber: null,
  bankName: null,
  bankAccountName: null,
  bankAccountNumber: null,
  paystackPublicKey: null,
  flutterwavePublicKey: null,
  hasPaystackSecret: false,
  hasFlutterwaveSecret: false,
  hasFlutterwaveWebhookSecret: false,
}

/**
 * Reads the singleton settings row (id 1). Degrades to defaults if absent.
 *
 * Secrets are collapsed to booleans before returning, because this value is
 * passed into client components. Use `getPaymentSecrets()` when the actual
 * key is needed server-side.
 */
export async function getPlatformSettings(): Promise<PlatformSettings> {
  const rows = await db
    .select({
      paystackEnabled: platformSettings.paystackEnabled,
      flutterwaveEnabled: platformSettings.flutterwaveEnabled,
      bankTransferEnabled: platformSettings.bankTransferEnabled,
      whatsappNumber: platformSettings.whatsappNumber,
      bankName: platformSettings.bankName,
      bankAccountName: platformSettings.bankAccountName,
      bankAccountNumber: platformSettings.bankAccountNumber,
      paystackPublicKey: platformSettings.paystackPublicKey,
      flutterwavePublicKey: platformSettings.flutterwavePublicKey,
      paystackSecretKey: platformSettings.paystackSecretKey,
      flutterwaveSecretKey: platformSettings.flutterwaveSecretKey,
      flutterwaveWebhookSecret: platformSettings.flutterwaveWebhookSecret,
    })
    .from(platformSettings)
    .where(eq(platformSettings.id, 1))
    .limit(1)

  const row = rows[0]
  if (!row) return DEFAULT_SETTINGS

  const { paystackSecretKey, flutterwaveSecretKey, flutterwaveWebhookSecret, ...safe } = row
  return {
    ...safe,
    hasPaystackSecret: Boolean(paystackSecretKey),
    hasFlutterwaveSecret: Boolean(flutterwaveSecretKey),
    hasFlutterwaveWebhookSecret: Boolean(flutterwaveWebhookSecret),
  }
}

export type PaymentSecrets = {
  paystackSecretKey: string | null
  flutterwaveSecretKey: string | null
  flutterwaveWebhookSecret: string | null
}

/**
 * The real gateway secrets, for server-side payment calls only.
 *
 * Never call this from anything whose return value reaches a client
 * component. An environment variable, where set, wins over the stored value,
 * so a deployment can keep secrets out of the database entirely.
 */
export async function getPaymentSecrets(): Promise<PaymentSecrets> {
  const rows = await db
    .select({
      paystackSecretKey: platformSettings.paystackSecretKey,
      flutterwaveSecretKey: platformSettings.flutterwaveSecretKey,
      flutterwaveWebhookSecret: platformSettings.flutterwaveWebhookSecret,
    })
    .from(platformSettings)
    .where(eq(platformSettings.id, 1))
    .limit(1)

  const row = rows[0]
  return {
    paystackSecretKey: process.env.PAYSTACK_SECRET_KEY || row?.paystackSecretKey || null,
    flutterwaveSecretKey:
      process.env.FLUTTERWAVE_SECRET_KEY || row?.flutterwaveSecretKey || null,
    flutterwaveWebhookSecret:
      process.env.FLUTTERWAVE_WEBHOOK_SECRET || row?.flutterwaveWebhookSecret || null,
  }
}

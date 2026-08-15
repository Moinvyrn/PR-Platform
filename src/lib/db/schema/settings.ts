import {
  pgTable,
  integer,
  boolean,
  text,
  timestamp,
  uuid,
  doublePrecision,
} from 'drizzle-orm/pg-core'
import { users } from './users'

// ---------------------------------------------------------------------------
// Platform Settings — singleton row (id always 1), admin-configurable toggles
// ---------------------------------------------------------------------------

export const platformSettings = pgTable('platform_settings', {
  id: integer('id').primaryKey().default(1),
  paystackEnabled: boolean('paystack_enabled').notNull().default(true),
  flutterwaveEnabled: boolean('flutterwave_enabled').notNull().default(false),
  bankTransferEnabled: boolean('bank_transfer_enabled').notNull().default(true),
  whatsappNumber: text('whatsapp_number'),

  // --- Manual bank transfer details, shown to the customer at checkout ---
  bankName: text('bank_name'),
  bankAccountName: text('bank_account_name'),
  bankAccountNumber: text('bank_account_number'),

  // --- Gateway credentials ---
  // Stored here so the business can enter its own keys from Admin → Settings
  // rather than sending live secrets to a developer to paste into env vars.
  //
  // Secrets are never returned to the browser: `getPlatformSettings()` omits
  // them, and the settings form only reports whether each one is set. Reading
  // them is confined to `getPaymentSecrets()`. Env vars still take precedence
  // when present, so existing deployments keep working and production can opt
  // out of DB-stored secrets entirely.
  paystackPublicKey: text('paystack_public_key'),
  paystackSecretKey: text('paystack_secret_key'),
  flutterwavePublicKey: text('flutterwave_public_key'),
  flutterwaveSecretKey: text('flutterwave_secret_key'),
  flutterwaveWebhookSecret: text('flutterwave_webhook_secret'),

  // Cached FX rate (how many NGN per 1 USD), refetched lazily when stale —
  // see src/lib/currency/exchange-rate.ts. Stored in the DB rather than an
  // in-memory cache so it survives serverless cold starts.
  usdToNgnRate: doublePrecision('usd_to_ngn_rate'),
  usdToNgnRateUpdatedAt: timestamp('usd_to_ngn_rate_updated_at', { withTimezone: true }),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
  updatedBy: uuid('updated_by').references(() => users.id, { onDelete: 'set null' }),
})

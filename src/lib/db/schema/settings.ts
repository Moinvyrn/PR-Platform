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
  // Cached FX rate (how many NGN per 1 USD), refetched lazily when stale —
  // see src/lib/currency/exchange-rate.ts. Stored in the DB rather than an
  // in-memory cache so it survives serverless cold starts.
  usdToNgnRate: doublePrecision('usd_to_ngn_rate'),
  usdToNgnRateUpdatedAt: timestamp('usd_to_ngn_rate_updated_at', { withTimezone: true }),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
  updatedBy: uuid('updated_by').references(() => users.id, { onDelete: 'set null' }),
})

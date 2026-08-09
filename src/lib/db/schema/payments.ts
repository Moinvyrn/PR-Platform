import {
  pgTable,
  uuid,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
} from 'drizzle-orm/pg-core'
import {
  paymentProviderEnum,
  paymentStatusEnum,
  discountTypeEnum,
  currencyEnum,
} from './enums'
import { users } from './users'
import { orders } from './orders'

// ---------------------------------------------------------------------------
// Payments — Architecture spec Section 4.4
// ---------------------------------------------------------------------------

export const payments = pgTable('payments', {
  id: uuid('id').primaryKey().defaultRandom(),
  orderId: uuid('order_id')
    .notNull()
    .references(() => orders.id, { onDelete: 'cascade' }),
  provider: paymentProviderEnum('provider').notNull(),
  providerReference: text('provider_reference').unique(),
  amountCents: integer('amount_cents').notNull(),
  currency: currencyEnum('currency').notNull().default('NGN'),
  status: paymentStatusEnum('status').notNull().default('pending'),
  verifiedAt: timestamp('verified_at', { withTimezone: true }),
  verifiedBy: uuid('verified_by').references(() => users.id, {
    onDelete: 'set null',
  }),
  bankTransferProofUrl: text('bank_transfer_proof_url'),
  rawWebhookPayload: jsonb('raw_webhook_payload'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

// ---------------------------------------------------------------------------
// Refunds — Architecture spec Section 4.4
// ---------------------------------------------------------------------------

export const refunds = pgTable('refunds', {
  id: uuid('id').primaryKey().defaultRandom(),
  paymentId: uuid('payment_id')
    .notNull()
    .references(() => payments.id, { onDelete: 'cascade' }),
  amountCents: integer('amount_cents').notNull(),
  reason: text('reason').notNull(),
  processedBy: uuid('processed_by')
    .notNull()
    .references(() => users.id),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

// ---------------------------------------------------------------------------
// Discount Codes — Architecture spec Section 4.4
// ---------------------------------------------------------------------------

export const discountCodes = pgTable('discount_codes', {
  id: uuid('id').primaryKey().defaultRandom(),
  code: text('code').unique().notNull(),
  discountType: discountTypeEnum('discount_type').notNull(),
  value: integer('value').notNull(),
  maxUses: integer('max_uses'),
  usedCount: integer('used_count').notNull().default(0),
  validFrom: timestamp('valid_from', { withTimezone: true }),
  validUntil: timestamp('valid_until', { withTimezone: true }),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

import {
  pgTable,
  uuid,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  primaryKey,
} from 'drizzle-orm/pg-core'
import { currencyEnum } from './enums'

// ---------------------------------------------------------------------------
// Package Categories — Architecture spec Section 4.2
// ---------------------------------------------------------------------------

export const packageCategories = pgTable('package_categories', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  slug: text('slug').unique().notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

// ---------------------------------------------------------------------------
// Packages — Architecture spec Section 4.2
// ---------------------------------------------------------------------------

export const packages = pgTable('packages', {
  id: uuid('id').primaryKey().defaultRandom(),
  categoryId: uuid('category_id').references(() => packageCategories.id, {
    onDelete: 'set null',
  }),
  name: text('name').notNull(),
  slug: text('slug').unique().notNull(),
  description: text('description'),
  priceCents: integer('price_cents').notNull(),
  currency: currencyEnum('currency').notNull().default('NGN'),
  discountedPriceCents: integer('discounted_price_cents'),
  deliveryDaysMin: integer('delivery_days_min'),
  deliveryDaysMax: integer('delivery_days_max'),
  targetRegion: text('target_region'),
  industry: text('industry'),
  features: jsonb('features').$type<string[]>().default([]),
  guaranteeText: text('guarantee_text'),
  isFeatured: boolean('is_featured').notNull().default(false),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
})

// ---------------------------------------------------------------------------
// Media Platforms — Architecture spec Section 4.2
// ---------------------------------------------------------------------------

export const mediaPlatforms = pgTable('media_platforms', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: text('name').notNull(),
  logoUrl: text('logo_url'),
  region: text('region'),
  category: text('category'),
  isActive: boolean('is_active').notNull().default(true),
  /** Part of the "PressCo Verified Media Network" — outlets the business has a
   *  confirmed relationship or publication access with. Defaults to false so
   *  nothing claims verification until staff explicitly marks it. */
  isVerified: boolean('is_verified').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

// ---------------------------------------------------------------------------
// Package ↔ Media Platform junction — Architecture spec Section 4.2
// ---------------------------------------------------------------------------

export const packageMediaPlatforms = pgTable(
  'package_media_platforms',
  {
    packageId: uuid('package_id')
      .notNull()
      .references(() => packages.id, { onDelete: 'cascade' }),
    mediaPlatformId: uuid('media_platform_id')
      .notNull()
      .references(() => mediaPlatforms.id, { onDelete: 'cascade' }),
  },
  (table) => [
    primaryKey({ columns: [table.packageId, table.mediaPlatformId] }),
  ]
)

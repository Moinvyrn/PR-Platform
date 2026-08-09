import {
  pgTable,
  uuid,
  text,
  timestamp,
} from 'drizzle-orm/pg-core'

// ---------------------------------------------------------------------------
// Quiz Responses — Architecture spec Section 4.6
// Schema now, build later (Phase 2)
// ---------------------------------------------------------------------------

export const quizResponses = pgTable('quiz_responses', {
  id: uuid('id').primaryKey().defaultRandom(),
  sessionId: text('session_id').notNull(),
  goal: text('goal'),
  budgetRange: text('budget_range'),
  industry: text('industry'),
  preferredCountry: text('preferred_country'),
  deliveryTime: text('delivery_time'),
  recommendedPackageIds: uuid('recommended_package_ids').array(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

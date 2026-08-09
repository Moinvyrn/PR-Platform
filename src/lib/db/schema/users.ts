import {
  pgTable,
  uuid,
  text,
  boolean,
  timestamp,
  jsonb,
} from 'drizzle-orm/pg-core'
import { userRoleEnum, staffPermissionEnum } from './enums'

// ---------------------------------------------------------------------------
// Users — Architecture spec Section 4.1
// ---------------------------------------------------------------------------

export const users = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  clerkId: text('clerk_id').unique().notNull(),
  role: userRoleEnum('role').notNull().default('customer'),
  fullName: text('full_name').notNull(),
  email: text('email').unique().notNull(),
  phone: text('phone'),
  businessName: text('business_name'),
  businessInfo: jsonb('business_info'),
  emailVerified: boolean('email_verified').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
})

// ---------------------------------------------------------------------------
// Staff Permissions — Architecture spec Section 4.1
// ---------------------------------------------------------------------------

export const staffPermissions = pgTable('staff_permissions', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  permission: staffPermissionEnum('permission').notNull(),
  grantedBy: uuid('granted_by').references(() => users.id, {
    onDelete: 'set null',
  }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

// ---------------------------------------------------------------------------
// Audit Logs — Architecture spec Section 4.1
// ---------------------------------------------------------------------------

export const auditLogs = pgTable('audit_logs', {
  id: uuid('id').primaryKey().defaultRandom(),
  actorId: uuid('actor_id').references(() => users.id, {
    onDelete: 'set null',
  }),
  action: text('action').notNull(), // e.g. "order.status_changed"
  targetType: text('target_type'), // e.g. "order", "payment"
  targetId: text('target_id'),
  metadata: jsonb('metadata'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

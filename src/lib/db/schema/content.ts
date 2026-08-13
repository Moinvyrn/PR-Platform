import {
  pgTable,
  uuid,
  text,
  timestamp,
} from 'drizzle-orm/pg-core'
import { blogStatusEnum, ticketStatusEnum } from './enums'
import { users } from './users'

// ---------------------------------------------------------------------------
// Blog Posts — Architecture spec Section 4.5
// ---------------------------------------------------------------------------

export const blogPosts = pgTable('blog_posts', {
  id: uuid('id').primaryKey().defaultRandom(),
  title: text('title').notNull(),
  slug: text('slug').unique().notNull(),
  excerpt: text('excerpt'),
  content: text('content'), // MDX or HTML
  featuredImageUrl: text('featured_image_url'),
  category: text('category'),
  tags: text('tags').array(),
  seoTitle: text('seo_title'),
  seoDescription: text('seo_description'),
  status: blogStatusEnum('status').notNull().default('draft'),
  scheduledFor: timestamp('scheduled_for', { withTimezone: true }),
  authorId: uuid('author_id')
    .notNull()
    .references(() => users.id),
  publishedAt: timestamp('published_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
})

// ---------------------------------------------------------------------------
// Support Tickets — Architecture spec Section 4.5
// ---------------------------------------------------------------------------

export const supportTickets = pgTable('support_tickets', {
  id: uuid('id').primaryKey().defaultRandom(),
  customerId: uuid('customer_id').references(() => users.id, {
    onDelete: 'set null',
  }),
  guestName: text('guest_name'),
  guestEmail: text('guest_email'),
  subject: text('subject').notNull(),
  message: text('message').notNull(),
  status: ticketStatusEnum('status').notNull().default('open'),
  assignedTo: uuid('assigned_to').references(() => users.id, {
    onDelete: 'set null',
  }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
})

// ---------------------------------------------------------------------------
// Email Templates — Architecture spec Section 4.5
// ---------------------------------------------------------------------------

export const emailTemplates = pgTable('email_templates', {
  id: uuid('id').primaryKey().defaultRandom(),
  key: text('key').unique().notNull(), // e.g. "order_confirmation"
  subject: text('subject').notNull(),
  bodyHtml: text('body_html').notNull(),
  updatedBy: uuid('updated_by').references(() => users.id, {
    onDelete: 'set null',
  }),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
})

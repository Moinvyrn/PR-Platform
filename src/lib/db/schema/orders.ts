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
  orderStatusEnum,
  submissionTypeEnum,
  fileTypeEnum,
  outletStatusEnum,
} from './enums'
import { users } from './users'
import { packages } from './packages'
import { mediaPlatforms } from './packages'

// ---------------------------------------------------------------------------
// Orders — Architecture spec Section 4.3
// ---------------------------------------------------------------------------

export const orders = pgTable('orders', {
  id: uuid('id').primaryKey().defaultRandom(),
  orderNumber: text('order_number').unique().notNull(),
  customerId: uuid('customer_id').references(() => users.id, {
    onDelete: 'set null',
  }),
  // Guest checkout fields (used when customerId is null)
  guestEmail: text('guest_email'),
  guestName: text('guest_name'),
  guestPhone: text('guest_phone'),
  packageId: uuid('package_id')
    .notNull()
    .references(() => packages.id),
  packageSnapshot: jsonb('package_snapshot').notNull(), // frozen copy at purchase
  status: orderStatusEnum('status').notNull().default('pending_payment'),
  submissionType: submissionTypeEnum('submission_type'),
  // Pasted release text or the brief for a "write it for me" order. Files and
  // Google Doc links live in `order_files`; this covers submissions that arrive
  // as plain text.
  pressReleaseBody: text('press_release_body'),
  submittedAt: timestamp('submitted_at', { withTimezone: true }),
  /**
   * Anything the customer has that this form cannot accept — images, logos,
   * video, data files, unusual requests. Until file uploads exist this is how
   * those arrive, and staff follow up by email. Flagged prominently on the
   * staff order view so it is never missed.
   */
  extraRequirements: text('extra_requirements'),
  extraRequirementsHandledAt: timestamp('extra_requirements_handled_at', {
    withTimezone: true,
  }),
  businessName: text('business_name'),
  publicationTitle: text('publication_title'),
  preferredPublicationDate: timestamp('preferred_publication_date', {
    withTimezone: true,
  }),
  additionalInstructions: text('additional_instructions'),
  assignedStaffId: uuid('assigned_staff_id').references(() => users.id, {
    onDelete: 'set null',
  }),
  deadline: timestamp('deadline', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
})

// ---------------------------------------------------------------------------
// Order Status History — Architecture spec Section 4.3
// ---------------------------------------------------------------------------

export const orderStatusHistory = pgTable('order_status_history', {
  id: uuid('id').primaryKey().defaultRandom(),
  orderId: uuid('order_id')
    .notNull()
    .references(() => orders.id, { onDelete: 'cascade' }),
  fromStatus: orderStatusEnum('from_status'),
  toStatus: orderStatusEnum('to_status').notNull(),
  changedBy: uuid('changed_by').references(() => users.id, {
    onDelete: 'set null',
  }),
  note: text('note'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

// ---------------------------------------------------------------------------
// Order Files — Architecture spec Section 4.3
// ---------------------------------------------------------------------------

export const orderFiles = pgTable('order_files', {
  id: uuid('id').primaryKey().defaultRandom(),
  orderId: uuid('order_id')
    .notNull()
    .references(() => orders.id, { onDelete: 'cascade' }),
  uploadedBy: uuid('uploaded_by').references(() => users.id, {
    onDelete: 'set null',
  }),
  fileType: fileTypeEnum('file_type').notNull(),
  fileUrl: text('file_url').notNull(),
  fileName: text('file_name').notNull(),
  mimeType: text('mime_type'),
  sizeBytes: integer('size_bytes'),
  googleDocUrl: text('google_doc_url'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

// ---------------------------------------------------------------------------
// Order Outlets — Architecture spec Section 4.3
// ---------------------------------------------------------------------------

export const orderOutlets = pgTable('order_outlets', {
  id: uuid('id').primaryKey().defaultRandom(),
  orderId: uuid('order_id')
    .notNull()
    .references(() => orders.id, { onDelete: 'cascade' }),
  mediaPlatformId: uuid('media_platform_id')
    .notNull()
    .references(() => mediaPlatforms.id),
  status: outletStatusEnum('status').notNull().default('pending'),
  publishedUrl: text('published_url'),
  replacedByOutletId: uuid('replaced_by_outlet_id').references(
    () => mediaPlatforms.id,
    { onDelete: 'set null' }
  ),
  notes: text('notes'),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
})

// ---------------------------------------------------------------------------
// Order Messages — Architecture spec Section 4.3
// ---------------------------------------------------------------------------

export const orderMessages = pgTable('order_messages', {
  id: uuid('id').primaryKey().defaultRandom(),
  orderId: uuid('order_id')
    .notNull()
    .references(() => orders.id, { onDelete: 'cascade' }),
  senderId: uuid('sender_id')
    .notNull()
    .references(() => users.id),
  body: text('body').notNull(),
  isInternalNote: boolean('is_internal_note').notNull().default(false),
  readAt: timestamp('read_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

// ---------------------------------------------------------------------------
// Order Message Attachments — Architecture spec Section 4.3
// ---------------------------------------------------------------------------

export const orderMessageAttachments = pgTable('order_message_attachments', {
  id: uuid('id').primaryKey().defaultRandom(),
  messageId: uuid('message_id')
    .notNull()
    .references(() => orderMessages.id, { onDelete: 'cascade' }),
  fileUrl: text('file_url').notNull(),
  fileName: text('file_name').notNull(),
})

// ---------------------------------------------------------------------------
// Publication Reports — Architecture spec Section 4.3
// ---------------------------------------------------------------------------

export const publicationReports = pgTable('publication_reports', {
  id: uuid('id').primaryKey().defaultRandom(),
  orderId: uuid('order_id')
    .unique()
    .notNull()
    .references(() => orders.id, { onDelete: 'cascade' }),
  pdfUrl: text('pdf_url').notNull(),
  campaignSummary: text('campaign_summary'),
  reachData: jsonb('reach_data'),
  generatedAt: timestamp('generated_at', { withTimezone: true }).notNull().defaultNow(),
})

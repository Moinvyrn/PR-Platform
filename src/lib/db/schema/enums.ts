import { pgEnum } from 'drizzle-orm/pg-core'

// ---------------------------------------------------------------------------
// Identity & Access
// ---------------------------------------------------------------------------

export const userRoleEnum = pgEnum('user_role', [
  'customer',
  'super_admin',
  'editor',
  'media_partner',
])

export const staffPermissionEnum = pgEnum('staff_permission', [
  'view_orders',
  'manage_orders',
  'manage_payments',
  'manage_packages',
  'manage_customers',
  'manage_staff',
  'manage_discounts',
  'view_audit_log',
  'manage_settings',
  'manage_media_platforms',
])

// ---------------------------------------------------------------------------
// Orders & Workflow
// ---------------------------------------------------------------------------

export const orderStatusEnum = pgEnum('order_status', [
  'pending_payment',
  'payment_received',
  'submission_required',
  'submitted',
  'under_review',
  'revision_requested',
  'approved',
  'scheduled',
  'distribution_in_progress',
  'partially_published',
  'completed',
  'cancelled',
  'refunded',
])

export const submissionTypeEnum = pgEnum('submission_type', [
  'has_release',
  'needs_writing',
  'needs_editing',
])

export const fileTypeEnum = pgEnum('file_type', [
  'press_release',
  'image',
  'logo',
  'supporting',
  'edited_document',
  'google_doc_link',
])

export const outletStatusEnum = pgEnum('outlet_status', [
  'pending',
  'submitted',
  'accepted',
  'published',
  'rejected',
  'replaced',
])

// ---------------------------------------------------------------------------
// Payments
// ---------------------------------------------------------------------------

export const paymentProviderEnum = pgEnum('payment_provider', [
  'paystack',
  'flutterwave',
  'bank_transfer',
])

export const paymentStatusEnum = pgEnum('payment_status', [
  'pending',
  'successful',
  'failed',
  'refunded',
])

export const discountTypeEnum = pgEnum('discount_type', [
  'percent',
  'fixed',
])

// ---------------------------------------------------------------------------
// Content
// ---------------------------------------------------------------------------

export const blogStatusEnum = pgEnum('blog_status', [
  'draft',
  'scheduled',
  'published',
  'unpublished',
])

export const ticketStatusEnum = pgEnum('ticket_status', [
  'open',
  'in_progress',
  'resolved',
  'closed',
])

// ---------------------------------------------------------------------------
// Currency
// ---------------------------------------------------------------------------

export const currencyEnum = pgEnum('currency', [
  'NGN',
  'USD',
  'GBP',
  'EUR',
])

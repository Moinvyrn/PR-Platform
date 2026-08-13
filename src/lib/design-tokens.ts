/**
 * Design Tokens — TypeScript exports
 * 
 * Status-to-label/class mappings for use in components.
 * Human-readable copy per architecture spec Section 6 voice guidelines:
 * "Status labels are what the customer actually experiences"
 */

// ---------------------------------------------------------------------------
// Order Status — Architecture spec Section 7
// ---------------------------------------------------------------------------

export const ORDER_STATUS_DISPLAY = {
  pending_payment: {
    label: 'Awaiting Payment',
    customerLabel: 'Complete your payment to get started',
    className: 'border-orange-200 bg-orange-50 text-orange-700',
    dotColor: 'bg-orange-500',
  },
  payment_received: {
    label: 'Payment Confirmed',
    customerLabel: 'Your payment has been received',
    className: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    dotColor: 'bg-emerald-500',
  },
  submission_required: {
    label: 'Submission Required',
    customerLabel: 'Submit your press release and materials',
    className: 'border-blue-200 bg-blue-50 text-blue-700',
    dotColor: 'bg-blue-500',
  },
  submitted: {
    label: 'Submitted',
    customerLabel: 'Your materials are in our queue',
    className: 'border-blue-200 bg-blue-50 text-blue-700',
    dotColor: 'bg-blue-500',
  },
  under_review: {
    label: 'Under Review',
    customerLabel: "We're reviewing your press release",
    className: 'border-violet-200 bg-violet-50 text-violet-700',
    dotColor: 'bg-violet-500',
  },
  revision_requested: {
    label: 'Revision Requested',
    customerLabel: 'We need a few changes — check the details',
    className: 'border-orange-200 bg-orange-50 text-orange-700',
    dotColor: 'bg-orange-500',
  },
  approved: {
    label: 'Approved',
    customerLabel: 'Your release has been approved',
    className: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    dotColor: 'bg-emerald-500',
  },
  scheduled: {
    label: 'Scheduled',
    customerLabel: 'Your release is scheduled for publication',
    className: 'border-cyan-200 bg-cyan-50 text-cyan-700',
    dotColor: 'bg-cyan-500',
  },
  distribution_in_progress: {
    label: 'Distribution In Progress',
    customerLabel: 'Your release is being sent to media outlets',
    className: 'border-indigo-200 bg-indigo-50 text-indigo-700',
    dotColor: 'bg-indigo-500',
  },
  partially_published: {
    label: 'Partially Published',
    customerLabel: 'Some outlets have published your release',
    className: 'border-teal-200 bg-teal-50 text-teal-700',
    dotColor: 'bg-teal-500',
  },
  completed: {
    label: 'Completed',
    customerLabel: 'Your campaign is complete — view your report',
    className: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    dotColor: 'bg-emerald-500',
  },
  cancelled: {
    label: 'Cancelled',
    customerLabel: 'This order has been cancelled',
    className: 'border-slate-200 bg-slate-50 text-slate-600',
    dotColor: 'bg-slate-400',
  },
  refunded: {
    label: 'Refunded',
    customerLabel: 'This order has been refunded',
    className: 'border-slate-200 bg-slate-50 text-slate-600',
    dotColor: 'bg-slate-400',
  },
} as const

export type OrderStatusKey = keyof typeof ORDER_STATUS_DISPLAY

// ---------------------------------------------------------------------------
// Payment Status
// ---------------------------------------------------------------------------

export const PAYMENT_STATUS_DISPLAY = {
  pending: {
    label: 'Pending',
    className: 'border-orange-200 bg-orange-50 text-orange-700',
  },
  successful: {
    label: 'Successful',
    className: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  },
  failed: {
    label: 'Failed',
    className: 'border-red-200 bg-red-50 text-red-700',
  },
  refunded: {
    label: 'Refunded',
    className: 'border-slate-200 bg-slate-50 text-slate-600',
  },
} as const

// ---------------------------------------------------------------------------
// Outlet Status
// ---------------------------------------------------------------------------

export const OUTLET_STATUS_DISPLAY = {
  pending: {
    label: 'Pending',
    className: 'border-orange-200 bg-orange-50 text-orange-700',
  },
  submitted: {
    label: 'Submitted',
    className: 'border-blue-200 bg-blue-50 text-blue-700',
  },
  accepted: {
    label: 'Accepted',
    className: 'border-cyan-200 bg-cyan-50 text-cyan-700',
  },
  published: {
    label: 'Published',
    className: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  },
  rejected: {
    label: 'Rejected',
    className: 'border-red-200 bg-red-50 text-red-700',
  },
  replaced: {
    label: 'Replaced',
    className: 'border-slate-200 bg-slate-50 text-slate-600',
  },
} as const

// ---------------------------------------------------------------------------
// Blog Post Status
// ---------------------------------------------------------------------------

export const BLOG_STATUS_DISPLAY = {
  draft: {
    label: 'Draft',
    className: 'border-slate-200 bg-slate-50 text-slate-600',
  },
  scheduled: {
    label: 'Scheduled',
    className: 'border-cyan-200 bg-cyan-50 text-cyan-700',
  },
  published: {
    label: 'Published',
    className: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  },
  unpublished: {
    label: 'Unpublished',
    className: 'border-orange-200 bg-orange-50 text-orange-700',
  },
} as const

// ---------------------------------------------------------------------------
// Support Ticket Status
// ---------------------------------------------------------------------------

export const TICKET_STATUS_DISPLAY = {
  open: {
    label: 'Open',
    className: 'border-blue-200 bg-blue-50 text-blue-700',
  },
  in_progress: {
    label: 'In Progress',
    className: 'border-violet-200 bg-violet-50 text-violet-700',
  },
  resolved: {
    label: 'Resolved',
    className: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  },
  closed: {
    label: 'Closed',
    className: 'border-slate-200 bg-slate-50 text-slate-600',
  },
} as const

// ---------------------------------------------------------------------------
// User Role Display
// ---------------------------------------------------------------------------

export const ROLE_DISPLAY = {
  customer: {
    label: 'Customer',
    className: 'border-blue-200 bg-blue-50 text-blue-700',
  },
  super_admin: {
    label: 'Super Admin',
    className: 'border-violet-200 bg-violet-50 text-violet-700',
  },
  editor: {
    label: 'Editor',
    className: 'border-cyan-200 bg-cyan-50 text-cyan-700',
  },
  media_partner: {
    label: 'Media Partner',
    className: 'border-orange-200 bg-orange-50 text-orange-700',
  },
} as const

// ---------------------------------------------------------------------------
// Order Status Workflow Steps (for stepper component)
// ---------------------------------------------------------------------------

export const ORDER_WORKFLOW_STEPS = [
  { key: 'pending_payment', label: 'Payment', icon: 'CreditCard' },
  { key: 'submission_required', label: 'Submit Materials', icon: 'Upload' },
  { key: 'under_review', label: 'Review', icon: 'Eye' },
  { key: 'approved', label: 'Approved', icon: 'CheckCircle' },
  { key: 'scheduled', label: 'Scheduled', icon: 'Calendar' },
  { key: 'distribution_in_progress', label: 'Distribution', icon: 'Send' },
  { key: 'completed', label: 'Completed', icon: 'Trophy' },
] as const

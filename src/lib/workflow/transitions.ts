import type { OrderStatus } from '@/lib/dal/orders'
import type { Permission } from '@/lib/auth/policy'

/**
 * Order status state machine.
 *
 * The legal moves live here rather than in the UI, so the server can reject an
 * illegal jump (say `pending_payment` straight to `completed`) no matter what a
 * crafted request asks for. The UI reads the same table to decide which buttons
 * to render, so the two can never drift.
 */

export type TransitionDefinition = {
  to: OrderStatus
  /** Button/label text shown to staff. */
  label: string
  /** One-line explanation of the consequence. */
  description: string
  /** Permission required to perform it. */
  permission: Permission
  /** Whether a note must accompany the change. */
  requiresNote?: boolean
  /** Visual weight for the action button. */
  tone?: 'default' | 'positive' | 'danger'
}

const ORDER_TRANSITIONS: Record<OrderStatus, TransitionDefinition[]> = {
  pending_payment: [
    {
      to: 'payment_received',
      label: 'Confirm payment',
      description: 'Record that payment has cleared — use for verified bank transfers.',
      permission: 'payment.manage',
      tone: 'positive',
    },
    {
      to: 'cancelled',
      label: 'Cancel order',
      description: 'Close this order. The customer is not charged.',
      permission: 'order.manage',
      requiresNote: true,
      tone: 'danger',
    },
  ],

  payment_received: [
    {
      to: 'submission_required',
      label: 'Request materials',
      description: 'Ask the customer to send their press release.',
      permission: 'order.manage',
    },
    {
      to: 'cancelled',
      label: 'Cancel order',
      description: 'Close this order.',
      permission: 'order.manage',
      requiresNote: true,
      tone: 'danger',
    },
  ],

  submission_required: [
    {
      to: 'cancelled',
      label: 'Cancel order',
      description: 'Close this order.',
      permission: 'order.manage',
      requiresNote: true,
      tone: 'danger',
    },
  ],

  submitted: [
    {
      to: 'under_review',
      label: 'Start review',
      description: 'Take this on and begin editorial review.',
      permission: 'order.update',
      tone: 'positive',
    },
    {
      to: 'revision_requested',
      label: 'Request revisions',
      description: 'Send it back to the customer. Explain what needs changing.',
      permission: 'order.update',
      requiresNote: true,
    },
  ],

  under_review: [
    {
      to: 'approved',
      label: 'Approve',
      description: 'Materials are ready for distribution.',
      permission: 'order.update',
      tone: 'positive',
    },
    {
      to: 'revision_requested',
      label: 'Request revisions',
      description: 'Send it back to the customer. Explain what needs changing.',
      permission: 'order.update',
      requiresNote: true,
    },
  ],

  revision_requested: [
    {
      to: 'under_review',
      label: 'Resume review',
      description: 'Pick the review back up without waiting for a resubmission.',
      permission: 'order.update',
    },
  ],

  approved: [
    {
      to: 'scheduled',
      label: 'Schedule',
      description: 'Queued for submission to outlets.',
      permission: 'order.manage',
    },
    {
      to: 'distribution_in_progress',
      label: 'Start distribution',
      description: 'Begin submitting to the outlets in this package.',
      permission: 'order.manage',
      tone: 'positive',
    },
  ],

  scheduled: [
    {
      to: 'distribution_in_progress',
      label: 'Start distribution',
      description: 'Begin submitting to the outlets in this package.',
      permission: 'order.manage',
      tone: 'positive',
    },
  ],

  distribution_in_progress: [
    {
      to: 'partially_published',
      label: 'Mark partially published',
      description: 'Some outlets are live, others still pending.',
      permission: 'order.manage',
    },
    {
      to: 'completed',
      label: 'Complete order',
      description: 'All outlets are live and the report is ready.',
      permission: 'order.manage',
      tone: 'positive',
    },
  ],

  partially_published: [
    {
      to: 'completed',
      label: 'Complete order',
      description: 'All outlets are live and the report is ready.',
      permission: 'order.manage',
      tone: 'positive',
    },
  ],

  // Terminal states — nothing follows them.
  completed: [],
  cancelled: [],
  refunded: [],
}

/** Transitions available from a status, before permission filtering. */
export function transitionsFrom(status: OrderStatus): TransitionDefinition[] {
  return ORDER_TRANSITIONS[status] ?? []
}

/** The definition for a specific move, or undefined if it is not legal. */
export function findTransition(
  from: OrderStatus,
  to: OrderStatus
): TransitionDefinition | undefined {
  return transitionsFrom(from).find((t) => t.to === to)
}

/** Whether a status has no successors. */
export function isTerminal(status: OrderStatus): boolean {
  return transitionsFrom(status).length === 0
}

// ---------------------------------------------------------------------------
// Outlet fulfilment
// ---------------------------------------------------------------------------

export type OutletStatus =
  | 'pending'
  | 'submitted'
  | 'accepted'
  | 'published'
  | 'rejected'
  | 'replaced'

export const OUTLET_STATUSES: {
  value: OutletStatus
  label: string
  /** Published outlets must carry a live URL. */
  requiresUrl?: boolean
}[] = [
  { value: 'pending', label: 'Pending' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'accepted', label: 'Accepted' },
  { value: 'published', label: 'Published', requiresUrl: true },
  { value: 'rejected', label: 'Rejected' },
  { value: 'replaced', label: 'Replaced' },
]

export function outletStatusRequiresUrl(status: OutletStatus): boolean {
  return OUTLET_STATUSES.find((s) => s.value === status)?.requiresUrl === true
}

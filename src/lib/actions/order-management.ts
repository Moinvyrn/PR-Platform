'use server'

import { revalidatePath } from 'next/cache'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/lib/db'
import {
  auditLogs,
  orderOutlets,
  orderStatusHistory,
  orders,
  payments,
} from '@/lib/db/schema'
import { actorCan, requireActor } from '@/lib/auth/dal'
import { getOrderForStaff } from '@/lib/dal/admin-orders'
import type { OrderStatus } from '@/lib/dal/orders'
import {
  findTransition,
  outletStatusRequiresUrl,
  type OutletStatus,
} from '@/lib/workflow/transitions'
import { notifyOrderStatus } from '@/lib/email/notifications'
import { generatePublicationReport } from '@/lib/reports/generate'
import {
  type ActionState,
  fieldErrorState,
  formErrorState,
  successState,
} from '@/lib/types/action-state'

const ORDER_STATUSES = [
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
] as const

const OUTLET_STATUSES = [
  'pending',
  'submitted',
  'accepted',
  'published',
  'rejected',
  'replaced',
] as const

function revalidateOrder(orderId: string) {
  revalidatePath('/admin/orders')
  revalidatePath(`/admin/orders/${orderId}`)
  revalidatePath('/admin/dashboard')
  revalidatePath('/staff/orders')
  revalidatePath('/dashboard')
  revalidatePath('/dashboard/orders')
  revalidatePath(`/dashboard/orders/${orderId}`)
}

// ---------------------------------------------------------------------------
// Status transitions
// ---------------------------------------------------------------------------

const statusSchema = z.object({
  orderId: z.string().uuid(),
  toStatus: z.enum(ORDER_STATUSES),
  note: z
    .string()
    .trim()
    .max(1000, 'Keep the note under 1000 characters.')
    .transform((v) => (v.length === 0 ? null : v))
    .nullable(),
})

/**
 * Move an order to a new status.
 *
 * Three independent checks before anything is written:
 *   1. the actor is in scope for this order (editors: assigned only);
 *   2. the transition is legal from the current status;
 *   3. the actor holds the permission that transition requires.
 *
 * The status change, its history entry, and the audit row go in one batch, so
 * an order can never change state without a matching trail.
 */
export async function changeOrderStatus(
  _previous: ActionState<'note'>,
  formData: FormData
): Promise<ActionState<'note'>> {
  const actor = await requireActor()

  const parsed = statusSchema.safeParse({
    orderId: String(formData.get('orderId') ?? ''),
    toStatus: String(formData.get('toStatus') ?? ''),
    note: String(formData.get('note') ?? ''),
  })
  if (!parsed.success) {
    return formErrorState<'note'>('That status change is not recognised.')
  }
  const { orderId, toStatus, note } = parsed.data

  const record = await getOrderForStaff(orderId, actor)
  if (!record) return formErrorState<'note'>('That order could not be found.')

  const from = record.order.status as OrderStatus

  if (from === toStatus) {
    return formErrorState<'note'>(`This order is already "${toStatus}".`)
  }

  const transition = findTransition(from, toStatus)
  if (!transition) {
    return formErrorState<'note'>(
      `An order cannot move from "${from}" to "${toStatus}".`
    )
  }

  if (!actorCan(actor, transition.permission)) {
    return formErrorState<'note'>('You do not have permission to do that.')
  }

  if (transition.requiresNote && !note) {
    return fieldErrorState<'note'>(
      { note: ['Add a note explaining this change.'] },
      'This change needs a note.'
    )
  }

  // Cancelling closes out any payment we were still waiting on. Left `pending`
  // it would keep showing on the dashboard as money awaiting confirmation.
  const closesOutPayment = toStatus === 'cancelled'

  // A manual "Confirm payment" click — the only way bank transfers ever get
  // confirmed, and also usable as an override for other providers — must
  // settle the payment row itself. Without this the order moves forward but
  // the payment stays `pending` forever, which both keeps nagging the
  // dashboard about money already collected and undercounts real revenue
  // (grossCents only sums `successful` payments).
  const settlesPayment = toStatus === 'payment_received'

  try {
    await db.batch([
      db.update(orders).set({ status: toStatus }).where(eq(orders.id, orderId)),

      ...(closesOutPayment
        ? [
            db
              .update(payments)
              .set({ status: 'failed' })
              .where(
                and(eq(payments.orderId, orderId), eq(payments.status, 'pending'))
              ),
          ]
        : []),

      ...(settlesPayment
        ? [
            db
              .update(payments)
              .set({ status: 'successful', verifiedAt: new Date() })
              .where(
                and(eq(payments.orderId, orderId), eq(payments.status, 'pending'))
              ),
          ]
        : []),

      db.insert(orderStatusHistory).values({
        orderId,
        fromStatus: from,
        toStatus,
        changedBy: actor.id,
        note: note ?? transition.label,
      }),

      db.insert(auditLogs).values({
        actorId: actor.id,
        action: 'order.status_changed',
        targetType: 'order',
        targetId: orderId,
        metadata: {
          orderNumber: record.order.orderNumber,
          from,
          to: toStatus,
          note,
        },
      }),
    ] as never)
  } catch (error) {
    console.error('[changeOrderStatus]', error)
    return formErrorState<'note'>('Could not update the order. Please try again.')
  }

  // The client requires every update to reach the customer by email.
  await notifyOrderStatus(orderId, toStatus, note)

  // Fire-and-forget, same as the email above — a slow render/upload must
  // never block the status change itself. The customer may need to refresh
  // to see the download link appear a few seconds later.
  if (toStatus === 'completed') {
    void generatePublicationReport(orderId)
  }

  revalidateOrder(orderId)
  return successState<'note'>(`Order moved to "${transition.label}".`)
}

// ---------------------------------------------------------------------------
// Assignment
// ---------------------------------------------------------------------------

const assignSchema = z.object({
  orderId: z.string().uuid(),
  // Empty string means "unassign".
  staffId: z
    .string()
    .trim()
    .transform((v) => (v.length === 0 ? null : v))
    .nullable()
    .refine(
      (v) => v === null || z.string().uuid().safeParse(v).success,
      'Choose a valid staff member.'
    ),
})

/** Assign or unassign the staff member responsible for an order. */
export async function assignOrder(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const actor = await requireActor()

  // Assignment is a management action — editors cannot reassign their own work.
  if (!actorCan(actor, 'order.manage')) {
    return formErrorState('You do not have permission to assign orders.')
  }

  const parsed = assignSchema.safeParse({
    orderId: String(formData.get('orderId') ?? ''),
    staffId: String(formData.get('staffId') ?? ''),
  })
  if (!parsed.success) return formErrorState('Invalid assignment request.')
  const { orderId, staffId } = parsed.data

  const record = await getOrderForStaff(orderId, actor)
  if (!record) return formErrorState('That order could not be found.')

  try {
    await db.batch([
      db.update(orders).set({ assignedStaffId: staffId }).where(eq(orders.id, orderId)),

      db.insert(auditLogs).values({
        actorId: actor.id,
        action: staffId ? 'order.assigned' : 'order.unassigned',
        targetType: 'order',
        targetId: orderId,
        metadata: {
          orderNumber: record.order.orderNumber,
          from: record.order.assignedStaffId,
          to: staffId,
        },
      }),
    ] as never)
  } catch (error) {
    console.error('[assignOrder]', error)
    return formErrorState('Could not assign the order. Please try again.')
  }

  revalidateOrder(orderId)
  return successState(staffId ? 'Order assigned.' : 'Order unassigned.')
}

// ---------------------------------------------------------------------------
// Outlet fulfilment
// ---------------------------------------------------------------------------

const outletSchema = z.object({
  orderId: z.string().uuid(),
  outletId: z.string().uuid(),
  status: z.enum(OUTLET_STATUSES),
  publishedUrl: z
    .string()
    .trim()
    .transform((v) => (v.length === 0 ? null : v))
    .nullable()
    .refine(
      (v) => v === null || /^https?:\/\/\S+$/i.test(v),
      'Enter a valid link starting with http:// or https://'
    ),
  notes: z
    .string()
    .trim()
    .max(500, 'Keep notes under 500 characters.')
    .transform((v) => (v.length === 0 ? null : v))
    .nullable(),
})

/**
 * Update one outlet's fulfilment state.
 *
 * A "published" outlet must carry a live URL — that link is what the customer
 * and the final report depend on, so it is enforced here rather than trusted to
 * the form.
 */
export async function updateOutletStatus(
  _previous: ActionState<'publishedUrl'>,
  formData: FormData
): Promise<ActionState<'publishedUrl'>> {
  const actor = await requireActor()

  if (!actorCan(actor, 'order.update')) {
    return formErrorState<'publishedUrl'>('You do not have permission to do that.')
  }

  const parsed = outletSchema.safeParse({
    orderId: String(formData.get('orderId') ?? ''),
    outletId: String(formData.get('outletId') ?? ''),
    status: String(formData.get('status') ?? ''),
    publishedUrl: String(formData.get('publishedUrl') ?? ''),
    notes: String(formData.get('notes') ?? ''),
  })
  if (!parsed.success) {
    return fieldErrorState<'publishedUrl'>(
      z.flattenError(parsed.error).fieldErrors as Partial<
        Record<'publishedUrl', readonly string[]>
      >
    )
  }
  const { orderId, outletId, status, publishedUrl, notes } = parsed.data

  const record = await getOrderForStaff(orderId, actor)
  if (!record) return formErrorState<'publishedUrl'>('That order could not be found.')

  if (outletStatusRequiresUrl(status as OutletStatus) && !publishedUrl) {
    return fieldErrorState<'publishedUrl'>(
      { publishedUrl: ['Add the live article URL before marking it published.'] },
      'A published outlet needs its live link.'
    )
  }

  // Confirm the outlet row belongs to this order — never trust the pairing.
  const [existing] = await db
    .select()
    .from(orderOutlets)
    .where(eq(orderOutlets.id, outletId))
    .limit(1)

  if (!existing || existing.orderId !== orderId) {
    return formErrorState<'publishedUrl'>('That outlet is not part of this order.')
  }

  try {
    await db.batch([
      db
        .update(orderOutlets)
        .set({ status, publishedUrl, notes })
        .where(eq(orderOutlets.id, outletId)),

      db.insert(auditLogs).values({
        actorId: actor.id,
        action: 'order.outlet_updated',
        targetType: 'order',
        targetId: orderId,
        metadata: {
          orderNumber: record.order.orderNumber,
          outletId,
          from: existing.status,
          to: status,
          publishedUrl,
        },
      }),
    ] as never)
  } catch (error) {
    console.error('[updateOutletStatus]', error)
    return formErrorState<'publishedUrl'>('Could not update the outlet. Please try again.')
  }

  revalidateOrder(orderId)
  return successState<'publishedUrl'>('Outlet updated.')
}

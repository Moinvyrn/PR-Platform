import 'server-only'
import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { orderStatusHistory, orders, payments } from '@/lib/db/schema'
import { getOrderByNumber, getOrderPayments } from '@/lib/dal/orders'
import { verifyTransaction } from './paystack'
import { verifyTransaction as verifyFlutterwaveTransaction } from './flutterwave'
import { notifyOrderStatus } from '@/lib/email/notifications'

/**
 * Advance a paid order: payment → successful, order → submission_required, plus
 * the status-history entries recording the transition. One atomic batch.
 *
 * This deliberately lives OUTSIDE any `'use server'` module. Every export of a
 * `'use server'` file is exposed as a callable server action, and a function
 * that settles an order must never be reachable from the client — only the
 * verified Paystack webhook and the server-side callback may call it.
 *
 * The order update is guarded on the row still being `pending_payment`, so when
 * the webhook and the redirect callback race, the loser is a no-op rather than a
 * duplicate transition.
 */
export async function markOrderPaid(
  orderId: string,
  paymentId: string | undefined,
  rawPayload: unknown
) {
  // Both history rows are written in one batch and would otherwise share an
  // identical created_at, leaving the timeline to sort them arbitrarily. Stamp
  // them explicitly so the order of events is always unambiguous.
  const paidAt = new Date()
  const awaitingAt = new Date(paidAt.getTime() + 1)

  const statements = [
    ...(paymentId
      ? [
          db
            .update(payments)
            .set({
              status: 'successful',
              verifiedAt: new Date(),
              rawWebhookPayload: rawPayload as Record<string, unknown>,
            })
            .where(eq(payments.id, paymentId)),
        ]
      : []),

    db
      .update(orders)
      .set({ status: 'submission_required' })
      .where(eq(orders.id, orderId)),

    db.insert(orderStatusHistory).values({
      orderId,
      fromStatus: 'pending_payment',
      toStatus: 'payment_received',
      note: 'Payment confirmed',
      createdAt: paidAt,
    }),

    db.insert(orderStatusHistory).values({
      orderId,
      fromStatus: 'payment_received',
      toStatus: 'submission_required',
      note: 'Awaiting press release materials',
      createdAt: awaitingAt,
    }),
  ] as const

  await db.batch(statements as never)

  await notifyOrderStatus(orderId, 'submission_required')
}

/**
 * Confirm a payment by asking Paystack directly, then advance the order.
 *
 * Called by the redirect callback page. A customer arriving at the callback URL
 * is not proof of payment — only Paystack's own record is — so the reference is
 * always verified server-side before anything is settled.
 *
 * The webhook performs the same transition independently; both paths are
 * idempotent, so whichever arrives first wins and the other is a no-op.
 */
export async function confirmPaystackPayment(
  reference: string
): Promise<{ ok: boolean; orderNumber?: string; message: string }> {
  const order = await getOrderByNumber(reference)
  if (!order) return { ok: false, message: 'That order could not be found.' }

  if (order.status !== 'pending_payment') {
    return {
      ok: true,
      orderNumber: order.orderNumber,
      message: 'Payment already confirmed.',
    }
  }

  const verified = await verifyTransaction(reference)
  if (!verified.ok) return { ok: false, message: verified.error }

  if (verified.status !== 'success') {
    return {
      ok: false,
      orderNumber: order.orderNumber,
      message:
        verified.status === 'failed'
          ? 'That payment did not go through. Please try again.'
          : 'Payment has not been completed yet.',
    }
  }

  const [payment] = await getOrderPayments(order.id)

  // Never settle an order for less than it costs.
  if (payment && verified.amountCents < payment.amountCents) {
    console.error(
      `[confirmPaystackPayment] underpayment on ${reference}: ${verified.amountCents} < ${payment.amountCents}`
    )
    return {
      ok: false,
      orderNumber: order.orderNumber,
      message: 'The amount paid does not match the order total. Please contact support.',
    }
  }

  await markOrderPaid(order.id, payment?.id, verified.raw)

  return { ok: true, orderNumber: order.orderNumber, message: 'Payment confirmed.' }
}

/**
 * Confirm a payment by asking Flutterwave directly, then advance the order.
 *
 * Mirrors `confirmPaystackPayment` exactly — see that function for the
 * rationale (never trust the redirect itself, always re-verify server-side).
 */
export async function confirmFlutterwavePayment(
  reference: string
): Promise<{ ok: boolean; orderNumber?: string; message: string }> {
  const order = await getOrderByNumber(reference)
  if (!order) return { ok: false, message: 'That order could not be found.' }

  if (order.status !== 'pending_payment') {
    return {
      ok: true,
      orderNumber: order.orderNumber,
      message: 'Payment already confirmed.',
    }
  }

  const verified = await verifyFlutterwaveTransaction(reference)
  if (!verified.ok) return { ok: false, message: verified.error }

  if (verified.status !== 'success') {
    return {
      ok: false,
      orderNumber: order.orderNumber,
      message:
        verified.status === 'failed'
          ? 'That payment did not go through. Please try again.'
          : 'Payment has not been completed yet.',
    }
  }

  const [payment] = await getOrderPayments(order.id)

  // Never settle an order for less than it costs.
  if (payment && verified.amountCents < payment.amountCents) {
    console.error(
      `[confirmFlutterwavePayment] underpayment on ${reference}: ${verified.amountCents} < ${payment.amountCents}`
    )
    return {
      ok: false,
      orderNumber: order.orderNumber,
      message: 'The amount paid does not match the order total. Please contact support.',
    }
  }

  await markOrderPaid(order.id, payment?.id, verified.raw)

  return { ok: true, orderNumber: order.orderNumber, message: 'Payment confirmed.' }
}

/**
 * Confirm a payment via whichever provider the order was actually placed
 * with, so the redirect callback page stays provider-agnostic.
 */
export async function confirmPayment(
  reference: string
): Promise<{ ok: boolean; orderNumber?: string; message: string }> {
  const order = await getOrderByNumber(reference)
  if (!order) return { ok: false, message: 'That order could not be found.' }

  const [payment] = await getOrderPayments(order.id)

  return payment?.provider === 'flutterwave'
    ? confirmFlutterwavePayment(reference)
    : confirmPaystackPayment(reference)
}

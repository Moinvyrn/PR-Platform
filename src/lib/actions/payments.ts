'use server'

import { redirect } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/lib/db'
import { payments } from '@/lib/db/schema'
import { getOrderByNumber, getOrderPayments } from '@/lib/dal/orders'
import { initializeTransaction } from '@/lib/payments/paystack'
import { initializeTransaction as initializeFlutterwaveTransaction } from '@/lib/payments/flutterwave'
import { resolvePublicUrl } from '@/lib/public-url'
import { type ActionState, formErrorState } from '@/lib/types/action-state'

/**
 * Start a Paystack transaction for an existing pending order and send the
 * customer to the hosted checkout page.
 *
 * The charged amount comes from the stored payment row, never from the request,
 * so a tampered form cannot change what is charged.
 */
export async function startPaystackPayment(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const orderNumber = String(formData.get('orderNumber') ?? '')
  if (!z.string().min(1).max(64).safeParse(orderNumber).success) {
    return formErrorState('Invalid order reference.')
  }

  const order = await getOrderByNumber(orderNumber)
  if (!order) return formErrorState('That order could not be found.')
  if (order.status !== 'pending_payment') {
    return formErrorState('This order has already been paid for.')
  }

  const [payment] = await getOrderPayments(order.id)
  if (!payment) return formErrorState('No payment record found for this order.')

  const snapshot = order.packageSnapshot as {
    contact?: { email?: string; fullName?: string }
    name?: string
  }
  const email = snapshot.contact?.email
  if (!email) return formErrorState('This order has no contact email.')

  // Must be publicly reachable — Paystack redirects the customer back here.
  const appUrl = await resolvePublicUrl()

  const result = await initializeTransaction({
    email,
    amountCents: payment.amountCents,
    // The order number doubles as the Paystack reference.
    reference: order.orderNumber,
    currency: payment.currency,
    callbackUrl: `${appUrl}/checkout/callback`,
    metadata: {
      orderId: order.id,
      orderNumber: order.orderNumber,
      packageName: snapshot.name ?? null,
    },
  })

  if (!result.ok) return formErrorState(result.error)

  // Record the reference now so the webhook can find this payment later.
  await db
    .update(payments)
    .set({ providerReference: result.reference })
    .where(eq(payments.id, payment.id))

  redirect(result.authorizationUrl)
}

/**
 * Start a Flutterwave transaction for an existing pending order and send the
 * customer to the hosted checkout page. Mirrors `startPaystackPayment` — see
 * that function for the rationale.
 */
export async function startFlutterwavePayment(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const orderNumber = String(formData.get('orderNumber') ?? '')
  if (!z.string().min(1).max(64).safeParse(orderNumber).success) {
    return formErrorState('Invalid order reference.')
  }

  const order = await getOrderByNumber(orderNumber)
  if (!order) return formErrorState('That order could not be found.')
  if (order.status !== 'pending_payment') {
    return formErrorState('This order has already been paid for.')
  }

  const [payment] = await getOrderPayments(order.id)
  if (!payment) return formErrorState('No payment record found for this order.')

  const snapshot = order.packageSnapshot as {
    contact?: { email?: string; fullName?: string }
    name?: string
  }
  const email = snapshot.contact?.email
  if (!email) return formErrorState('This order has no contact email.')

  // Must be publicly reachable — Flutterwave redirects the customer back here.
  const appUrl = await resolvePublicUrl()

  const result = await initializeFlutterwaveTransaction({
    email,
    name: snapshot.contact?.fullName ?? email,
    amountCents: payment.amountCents,
    // The order number doubles as the Flutterwave tx_ref.
    reference: order.orderNumber,
    currency: payment.currency,
    callbackUrl: `${appUrl}/checkout/callback`,
    metadata: {
      orderId: order.id,
      orderNumber: order.orderNumber,
      packageName: snapshot.name ?? null,
    },
  })

  if (!result.ok) return formErrorState(result.error)

  // Record the reference now so the webhook can find this payment later.
  await db
    .update(payments)
    .set({ providerReference: result.reference })
    .where(eq(payments.id, payment.id))

  redirect(result.authorizationUrl)
}


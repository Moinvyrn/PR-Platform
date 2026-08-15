import { NextRequest, NextResponse } from 'next/server'
import { getOrderByNumber, getOrderPayments } from '@/lib/dal/orders'
import { markOrderPaid } from '@/lib/payments/settle'
import { verifyWebhookSignature } from '@/lib/payments/paystack'

/**
 * Paystack webhook.
 *
 * The signature is computed over the *raw* body, so the body is read as text
 * and only parsed after the digest matches. Unverified requests are rejected
 * before any database work happens.
 *
 * Paystack retries on non-2xx, so this handler is idempotent: a repeated
 * `charge.success` for an order that has already advanced is acknowledged
 * without changing anything.
 */
export async function POST(request: NextRequest) {
  const rawBody = await request.text()
  const signature = request.headers.get('x-paystack-signature')

  if (!(await verifyWebhookSignature(rawBody, signature))) {
    console.warn('[paystack webhook] rejected: bad signature')
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
  }

  let event: { event?: string; data?: Record<string, unknown> }
  try {
    event = JSON.parse(rawBody)
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const type = event.event
  const data = event.data ?? {}
  const reference = typeof data.reference === 'string' ? data.reference : null

  // Acknowledge events we don't act on so Paystack stops retrying them.
  if (type !== 'charge.success') {
    return NextResponse.json({ received: true, ignored: type })
  }

  if (!reference) {
    return NextResponse.json({ error: 'Missing reference' }, { status: 400 })
  }

  try {
    const order = await getOrderByNumber(reference)
    if (!order) {
      // 200 so Paystack stops retrying — a reference we don't know is not a
      // transient failure and retrying will never succeed.
      console.warn(`[paystack webhook] unknown reference ${reference}`)
      return NextResponse.json({ received: true, unknown: true })
    }

    if (order.status !== 'pending_payment') {
      return NextResponse.json({ received: true, alreadyProcessed: true })
    }

    const [payment] = await getOrderPayments(order.id)
    const paidCents = typeof data.amount === 'number' ? data.amount : 0

    // Refuse to settle an order for less than it costs.
    if (payment && paidCents < payment.amountCents) {
      console.error(
        `[paystack webhook] underpayment on ${reference}: ${paidCents} < ${payment.amountCents}`
      )
      return NextResponse.json({ received: true, underpaid: true })
    }

    await markOrderPaid(order.id, payment?.id, data)

    return NextResponse.json({ received: true, orderNumber: order.orderNumber })
  } catch (error) {
    // 500 tells Paystack to retry — appropriate for a transient database fault.
    console.error('[paystack webhook] processing error', error)
    return NextResponse.json({ error: 'Processing failed' }, { status: 500 })
  }
}

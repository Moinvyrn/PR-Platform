/**
 * One-off data-integrity correction.
 *
 * `changeOrderStatus` (src/lib/actions/order-management.ts) previously moved
 * an order to `payment_received` without settling its payment row, so any
 * order confirmed through that path — which is the ONLY way bank transfers
 * ever get confirmed — was left with a payment permanently stuck at
 * `pending`, even though the order had genuinely progressed. That's now
 * fixed at the source; this corrects the historical rows it already left
 * behind, with a proper audit_logs entry for traceability.
 *
 * Only touches payments that are still `pending` on an order that has moved
 * on to a `pending_payment`-and-beyond state (i.e. genuinely paid, not an
 * order still legitimately awaiting payment).
 *
 * Run with:  npx tsx --env-file=.env.local src/lib/db/fix-stale-payments.ts
 */
import { and, eq, inArray, notInArray } from 'drizzle-orm'
import { db } from './index'
import { auditLogs, orders, payments, users } from './schema'

async function main() {
  const stale = await db
    .select({
      paymentId: payments.id,
      amountCents: payments.amountCents,
      orderId: orders.id,
      orderNumber: orders.orderNumber,
      orderStatus: orders.status,
    })
    .from(payments)
    .innerJoin(orders, eq(payments.orderId, orders.id))
    .where(
      and(
        eq(payments.status, 'pending'),
        notInArray(orders.status, ['pending_payment', 'cancelled', 'refunded'])
      )
    )

  if (stale.length === 0) {
    console.log('No stale pending payments found. Nothing to do.')
    return
  }

  console.log(`Found ${stale.length} stale pending payment(s):`)
  for (const row of stale) {
    console.log(`  ${row.orderNumber} — order status "${row.orderStatus}", ₦${row.amountCents / 100}`)
  }

  const [admin] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.role, 'super_admin'))
    .limit(1)

  const now = new Date()

  await db.batch([
    db
      .update(payments)
      .set({ status: 'successful', verifiedAt: now })
      .where(
        inArray(
          payments.id,
          stale.map((r) => r.paymentId)
        )
      ),
    ...stale.map((row) =>
      db.insert(auditLogs).values({
        actorId: admin?.id ?? null,
        action: 'payment.manual_correction',
        targetType: 'payment',
        targetId: row.paymentId,
        metadata: {
          reason:
            'Order had progressed past pending_payment but the payment row was never settled, due to a bug in changeOrderStatus. Corrected retroactively.',
          orderId: row.orderId,
          orderNumber: row.orderNumber,
          orderStatusAtCorrection: row.orderStatus,
          amountCents: row.amountCents,
          correctedAt: now.toISOString(),
        },
      })
    ),
  ] as never)

  console.log(`\nCorrected ${stale.length} payment(s) and logged the fix to audit_logs.`)
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error)
    process.exit(1)
  })

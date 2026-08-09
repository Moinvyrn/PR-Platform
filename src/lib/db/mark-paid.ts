/**
 * Dev utility — simulate a confirmed payment.
 *
 * Paystack is not configured locally, so orders would otherwise sit at
 * `pending_payment` forever and the rest of the lifecycle would be untestable.
 * This runs the exact same settlement path the real webhook uses.
 *
 * Development only. It does not verify anything with a payment provider.
 *
 *   npm run db:mark-paid -- --order PRP-2026-123456
 */
import { eq } from 'drizzle-orm'
import { db } from './index'
import { orders, payments } from './schema'
import { markOrderPaid } from '../payments/settle'

function arg(flag: string) {
  const i = process.argv.indexOf(flag)
  return i !== -1 ? process.argv[i + 1] : undefined
}

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to run in production.')
  }

  const orderNumber = arg('--order')
  if (!orderNumber) {
    console.error('\nUsage: npm run db:mark-paid -- --order PRP-2026-123456\n')
    process.exit(1)
  }

  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.orderNumber, orderNumber))
    .limit(1)

  if (!order) {
    console.error(`\nNo order found with number ${orderNumber}\n`)
    process.exit(1)
  }

  if (order.status !== 'pending_payment') {
    console.log(`\nOrder ${orderNumber} is already "${order.status}" — nothing to do.\n`)
    return
  }

  const [payment] = await db
    .select()
    .from(payments)
    .where(eq(payments.orderId, order.id))
    .limit(1)

  await markOrderPaid(order.id, payment?.id, { simulated: true, at: new Date().toISOString() })

  const [updated] = await db.select().from(orders).where(eq(orders.id, order.id)).limit(1)

  console.log(`\n  ${orderNumber}: pending_payment -> ${updated.status}`)
  console.log(`\n  Now open http://localhost:3000/dashboard/orders to submit materials.\n`)
}

main()
  .catch((err) => {
    console.error('\nFailed:', err.message ?? err)
    process.exit(1)
  })
  .then(() => process.exit(0))

/**
 * Dev utility — inspect orders.
 *
 * There is no order UI yet, so this is how you confirm a checkout actually
 * wrote what it should.
 *
 *   npm run db:orders                  # 10 most recent
 *   npm run db:orders -- --limit 30
 *   npm run db:orders -- --order PRP-2026-123456   # full detail for one order
 */
import { desc, eq } from 'drizzle-orm'
import { db } from './index'
import {
  mediaPlatforms,
  orderOutlets,
  orderStatusHistory,
  orders,
  payments,
} from './schema'

function arg(flag: string) {
  const i = process.argv.indexOf(flag)
  return i !== -1 ? process.argv[i + 1] : undefined
}

const money = (cents: number, currency = 'NGN') =>
  `${currency} ${(cents / 100).toLocaleString('en-NG')}`

async function detail(orderNumber: string) {
  const [order] = await db
    .select()
    .from(orders)
    .where(eq(orders.orderNumber, orderNumber))
    .limit(1)

  if (!order) {
    console.log(`\nNo order found with number ${orderNumber}\n`)
    return
  }

  const snap = order.packageSnapshot as {
    name?: string
    outlets?: { name: string }[]
    pricing?: { subtotalCents: number; discountCents: number; totalCents: number; discountCode: string | null }
    contact?: { fullName?: string; email?: string; phone?: string }
  }

  console.log(`\n${'='.repeat(60)}`)
  console.log(`  ${order.orderNumber}`)
  console.log(`${'='.repeat(60)}\n`)
  console.log(`  Status         ${order.status}`)
  console.log(`  Package        ${snap.name ?? '—'}`)
  console.log(`  Customer       ${order.customerId ? 'registered user' : 'guest'}`)
  console.log(`  Contact        ${snap.contact?.fullName ?? order.guestName ?? '—'} <${snap.contact?.email ?? order.guestEmail ?? '—'}>`)
  console.log(`  Submission     ${order.submissionType ?? '—'}`)
  console.log(`  Created        ${order.createdAt.toLocaleString('en-NG')}`)

  if (snap.pricing) {
    console.log(`\n  Pricing`)
    console.log(`    Subtotal     ${money(snap.pricing.subtotalCents)}`)
    if (snap.pricing.discountCents > 0) {
      console.log(`    Discount     -${money(snap.pricing.discountCents)}  (${snap.pricing.discountCode})`)
    }
    console.log(`    Total        ${money(snap.pricing.totalCents)}`)
  }

  const pays = await db.select().from(payments).where(eq(payments.orderId, order.id))
  console.log(`\n  Payments (${pays.length})`)
  for (const p of pays) {
    console.log(`    ${p.provider.padEnd(14)} ${p.status.padEnd(12)} ${money(p.amountCents, p.currency)}${p.providerReference ? `  ref=${p.providerReference}` : ''}`)
  }

  const hist = await db
    .select()
    .from(orderStatusHistory)
    .where(eq(orderStatusHistory.orderId, order.id))
    .orderBy(orderStatusHistory.createdAt)
  console.log(`\n  Timeline (${hist.length})`)
  for (const h of hist) {
    console.log(`    ${h.createdAt.toLocaleString('en-NG').padEnd(24)} ${(h.fromStatus ?? 'new').padEnd(20)} -> ${h.toStatus}`)
  }

  const outlets = await db
    .select({ name: mediaPlatforms.name, status: orderOutlets.status, url: orderOutlets.publishedUrl })
    .from(orderOutlets)
    .innerJoin(mediaPlatforms, eq(orderOutlets.mediaPlatformId, mediaPlatforms.id))
    .where(eq(orderOutlets.orderId, order.id))
    .orderBy(mediaPlatforms.name)

  console.log(`\n  Outlets (${outlets.length})`)
  for (const o of outlets) {
    console.log(`    ${o.status.padEnd(12)} ${o.name}${o.url ? `  ${o.url}` : ''}`)
  }
  console.log()
}

async function list(limit: number) {
  const rows = await db
    .select({
      orderNumber: orders.orderNumber,
      status: orders.status,
      snapshot: orders.packageSnapshot,
      customerId: orders.customerId,
      guestEmail: orders.guestEmail,
      createdAt: orders.createdAt,
    })
    .from(orders)
    .orderBy(desc(orders.createdAt))
    .limit(limit)

  if (rows.length === 0) {
    console.log('\nNo orders yet. Place one at http://localhost:3000/packages\n')
    return
  }

  console.log(`\n${rows.length} most recent order(s):\n`)
  for (const r of rows) {
    const snap = r.snapshot as { name?: string; pricing?: { totalCents: number } }
    const who = r.customerId ? 'account' : `guest ${r.guestEmail ?? ''}`
    console.log(`  ${r.orderNumber}  ${r.status.padEnd(20)} ${(snap.name ?? '—').padEnd(22)} ${snap.pricing ? money(snap.pricing.totalCents).padEnd(16) : ''.padEnd(16)} ${who}`)
  }
  console.log(`\n  Detail: npm run db:orders -- --order ${rows[0].orderNumber}\n`)
}

async function main() {
  const one = arg('--order')
  if (one) await detail(one)
  else await list(Number(arg('--limit') ?? 10) || 10)
}

main()
  .catch((err) => {
    console.error('\nFailed:', err.message ?? err)
    process.exit(1)
  })
  .then(() => process.exit(0))

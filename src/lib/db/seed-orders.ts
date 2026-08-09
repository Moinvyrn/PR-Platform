/**
 * Dev utility — create sample orders across the workflow.
 *
 * The admin queue is only meaningful with orders in it. This creates one order
 * per interesting state so every screen and control has something to act on.
 *
 * Development only. Every order it creates is prefixed SAMPLE in its business
 * name so they are easy to spot and delete.
 *
 *   npm run db:seed-orders
 *   npm run db:seed-orders -- --clean    # remove them again
 */
import { eq, like } from 'drizzle-orm'
import { randomUUID } from 'node:crypto'
import { db } from './index'
import {
  orderOutlets,
  orderStatusHistory,
  orderMessages,
  orders,
  payments,
  users,
} from './schema'
import { getPackages } from '../dal/packages'
import { buildPackageSnapshot, generateUniqueOrderNumber, getPackageOutletIds } from '../dal/orders'

const SAMPLE_TAG = 'SAMPLE'

type Scenario = {
  status:
    | 'pending_payment'
    | 'submission_required'
    | 'submitted'
    | 'under_review'
    | 'distribution_in_progress'
  paid: boolean
  withBody: boolean
  customer: { name: string; email: string; phone: string }
  title: string
}

const SCENARIOS: Scenario[] = [
  {
    status: 'pending_payment',
    paid: false,
    withBody: false,
    customer: { name: 'Adaeze Okonkwo', email: 'adaeze@example.com', phone: '+2348011111111' },
    title: 'Lagos fintech opens second office',
  },
  {
    status: 'submission_required',
    paid: true,
    withBody: false,
    customer: { name: 'Tunde Bakare', email: 'tunde@example.com', phone: '+2348022222222' },
    title: 'Solar startup closes Series A',
  },
  {
    status: 'submitted',
    paid: true,
    withBody: true,
    customer: { name: 'Chioma Eze', email: 'chioma@example.com', phone: '+2348033333333' },
    title: 'Agritech platform reaches 10,000 farmers',
  },
  {
    status: 'under_review',
    paid: true,
    withBody: true,
    customer: { name: 'Emeka Nwosu', email: 'emeka@example.com', phone: '+2348044444444' },
    title: 'Healthtech app launches in three states',
  },
  {
    status: 'distribution_in_progress',
    paid: true,
    withBody: true,
    customer: { name: 'Fatima Bello', email: 'fatima@example.com', phone: '+2348055555555' },
    title: 'EdTech firm partners with state ministry',
  },
]

const SAMPLE_BODY = `FOR IMMEDIATE RELEASE

Lagos, Nigeria — A sample press release created for local testing. It carries
enough structure to exercise the editorial review screens without being real
copy.

"This is placeholder copy for a test order," said a spokesperson.

About the company
A fictional company used only to populate the development database.

Media contact: press@example.com`

async function clean() {
  const rows = await db
    .select({ id: orders.id, orderNumber: orders.orderNumber })
    .from(orders)
    .where(like(orders.businessName, `${SAMPLE_TAG}%`))

  for (const row of rows) {
    await db.delete(orderMessages).where(eq(orderMessages.orderId, row.id))
    await db.delete(orderOutlets).where(eq(orderOutlets.orderId, row.id))
    await db.delete(orderStatusHistory).where(eq(orderStatusHistory.orderId, row.id))
    await db.delete(payments).where(eq(payments.orderId, row.id))
    await db.delete(orders).where(eq(orders.id, row.id))
  }

  console.log(`\nRemoved ${rows.length} sample order(s).\n`)
}

async function main() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to run in production.')
  }

  if (process.argv.includes('--clean')) {
    await clean()
    return
  }

  const packages = await getPackages({ sort: 'price_asc' })
  if (packages.length === 0) {
    throw new Error('No packages found — run `npm run db:seed` first.')
  }

  const [staff] = await db.select().from(users).where(eq(users.role, 'super_admin')).limit(1)

  console.log('\nCreating sample orders...\n')

  for (const [index, scenario] of SCENARIOS.entries()) {
    const pkg = packages[index % packages.length]
    const snapshot = await buildPackageSnapshot(pkg.id)
    if (!snapshot) continue

    const orderId = randomUUID()
    const paymentId = randomUUID()
    const orderNumber = await generateUniqueOrderNumber()
    const total = pkg.discountedPriceCents ?? pkg.priceCents
    const outletIds = await getPackageOutletIds(pkg.id)

    await db.batch([
      db.insert(orders).values({
        id: orderId,
        orderNumber,
        customerId: null,
        guestEmail: scenario.customer.email,
        guestName: scenario.customer.name,
        guestPhone: scenario.customer.phone,
        packageId: pkg.id,
        packageSnapshot: {
          ...snapshot,
          pricing: { subtotalCents: total, discountCents: 0, totalCents: total, discountCode: null },
          contact: {
            fullName: scenario.customer.name,
            email: scenario.customer.email,
            phone: scenario.customer.phone,
          },
        },
        status: scenario.status,
        submissionType: 'has_release',
        businessName: `${SAMPLE_TAG} ${scenario.customer.name.split(' ')[0]} Ltd`,
        publicationTitle: scenario.title,
        pressReleaseBody: scenario.withBody ? SAMPLE_BODY : null,
        submittedAt: scenario.withBody ? new Date() : null,
      }),

      db.insert(orderStatusHistory).values({
        orderId,
        fromStatus: null,
        toStatus: scenario.status,
        changedBy: staff?.id ?? null,
        note: 'Sample order created for testing',
      }),

      db.insert(payments).values({
        id: paymentId,
        orderId,
        provider: index % 2 === 0 ? 'paystack' : 'bank_transfer',
        amountCents: total,
        currency: pkg.currency,
        status: scenario.paid ? 'successful' : 'pending',
        verifiedAt: scenario.paid ? new Date() : null,
      }),

      ...(outletIds.length > 0
        ? [
            db.insert(orderOutlets).values(
              outletIds.map((mediaPlatformId) => ({
                orderId,
                mediaPlatformId,
                status: 'pending' as const,
              }))
            ),
          ]
        : []),
    ] as never)

    console.log(
      `  ✓ ${orderNumber}  ${scenario.status.padEnd(26)} ${pkg.name} (${outletIds.length} outlets)`
    )
  }

  console.log('\nDone. Open http://localhost:3000/admin/orders\n')
  console.log('  Remove them later with: npm run db:seed-orders -- --clean\n')
}

main()
  .catch((err) => {
    console.error('\nFailed:', err.message ?? err)
    process.exit(1)
  })
  .then(() => process.exit(0))

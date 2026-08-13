import 'server-only'
import { and, desc, eq, inArray } from 'drizzle-orm'
import { db } from '@/lib/db'
import {
  mediaPlatforms,
  orderOutlets,
  orderStatusHistory,
  orders,
  packageCategories,
  packageMediaPlatforms,
  packages,
  payments,
  publicationReports,
  users,
} from '@/lib/db/schema'
import type { SessionActor } from '@/lib/auth/dal'
import { getUsdToNgnRate, ngnCentsToUsdCents } from '@/lib/currency/exchange-rate'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/**
 * Frozen copy of the package at the moment of purchase. Orders never join live
 * package rows, so later edits or archival cannot rewrite purchase history
 * (architecture spec Section 4.2).
 */
export type PackageSnapshot = {
  id: string
  name: string
  slug: string
  description: string | null
  priceCents: number
  discountedPriceCents: number | null
  priceCentsUsd: number | null
  currency: string
  deliveryDaysMin: number | null
  deliveryDaysMax: number | null
  features: string[]
  guaranteeText: string | null
  categoryName: string | null
  outlets: { id: string; name: string; region: string | null }[]
  capturedAt: string
}

export type OrderStatus =
  | 'pending_payment'
  | 'payment_received'
  | 'submission_required'
  | 'submitted'
  | 'under_review'
  | 'revision_requested'
  | 'approved'
  | 'scheduled'
  | 'distribution_in_progress'
  | 'partially_published'
  | 'completed'
  | 'cancelled'
  | 'refunded'

export type OrderSummary = {
  id: string
  orderNumber: string
  status: OrderStatus
  customerId: string | null
  guestEmail: string | null
  guestName: string | null
  packageId: string
  packageSnapshot: PackageSnapshot
  businessName: string | null
  publicationTitle: string | null
  createdAt: Date
}

// ---------------------------------------------------------------------------
// Order number generation
// ---------------------------------------------------------------------------

/**
 * Generate a unique human-readable order number (PRP-YYYY-NNNNNN).
 *
 * `order_number` is UNIQUE, so a collision would fail the insert. Rather than
 * trust randomness, probe for an unused value and give up loudly after a
 * bounded number of attempts.
 */
export async function generateUniqueOrderNumber(attempts = 8): Promise<string> {
  const year = new Date().getFullYear()

  for (let i = 0; i < attempts; i++) {
    const random = Math.floor(Math.random() * 1_000_000)
      .toString()
      .padStart(6, '0')
    const candidate = `PRP-${year}-${random}`

    const [taken] = await db
      .select({ id: orders.id })
      .from(orders)
      .where(eq(orders.orderNumber, candidate))
      .limit(1)

    if (!taken) return candidate
  }

  throw new Error('Could not generate a unique order number')
}

// ---------------------------------------------------------------------------
// Snapshot building
// ---------------------------------------------------------------------------

/** Build the frozen package copy stored on the order. */
export async function buildPackageSnapshot(
  packageId: string
): Promise<PackageSnapshot | null> {
  const [pkg] = await db
    .select({
      pkg: packages,
      categoryName: packageCategories.name,
    })
    .from(packages)
    .leftJoin(packageCategories, eq(packages.categoryId, packageCategories.id))
    .where(eq(packages.id, packageId))
    .limit(1)

  if (!pkg) return null

  const outlets = await db
    .select({
      id: mediaPlatforms.id,
      name: mediaPlatforms.name,
      region: mediaPlatforms.region,
    })
    .from(packageMediaPlatforms)
    .innerJoin(mediaPlatforms, eq(packageMediaPlatforms.mediaPlatformId, mediaPlatforms.id))
    .where(eq(packageMediaPlatforms.packageId, packageId))
    .orderBy(mediaPlatforms.name)

  // Freeze the USD equivalent at today's rate, same rationale as freezing
  // priceCents — a later rate change must never rewrite purchase history.
  const usdRate = pkg.pkg.currency === 'NGN' ? await getUsdToNgnRate() : null
  const effectiveCents = pkg.pkg.discountedPriceCents ?? pkg.pkg.priceCents
  const priceCentsUsd = usdRate ? ngnCentsToUsdCents(effectiveCents, usdRate) : null

  return {
    id: pkg.pkg.id,
    name: pkg.pkg.name,
    slug: pkg.pkg.slug,
    description: pkg.pkg.description,
    priceCents: pkg.pkg.priceCents,
    discountedPriceCents: pkg.pkg.discountedPriceCents,
    priceCentsUsd,
    currency: pkg.pkg.currency,
    deliveryDaysMin: pkg.pkg.deliveryDaysMin,
    deliveryDaysMax: pkg.pkg.deliveryDaysMax,
    features: pkg.pkg.features ?? [],
    guaranteeText: pkg.pkg.guaranteeText,
    categoryName: pkg.categoryName,
    outlets,
    capturedAt: new Date().toISOString(),
  }
}

// ---------------------------------------------------------------------------
// Reads — scoped
// ---------------------------------------------------------------------------

/**
 * Fetch an order, enforcing record scope: customers only ever see their own,
 * editors see orders assigned to them, admins see everything
 * (blueprint Section 7.6).
 */
export async function getOrderForActor(
  orderId: string,
  actor: SessionActor
): Promise<OrderSummary | null> {
  const conditions = [eq(orders.id, orderId)]

  if (actor.role === 'customer' || actor.role === 'media_partner') {
    conditions.push(eq(orders.customerId, actor.id))
  } else if (actor.role === 'editor') {
    conditions.push(eq(orders.assignedStaffId, actor.id))
  }

  const [row] = await db
    .select()
    .from(orders)
    .where(and(...conditions))
    .limit(1)

  return (row as OrderSummary | undefined) ?? null
}

/**
 * Unscoped lookup by id — for internal/system use only (e.g. report
 * generation triggered from a status change), never exposed to a request
 * handler that hasn't already checked the caller's access.
 */
export async function getOrderById(orderId: string) {
  const [row] = await db
    .select()
    .from(orders)
    .where(eq(orders.id, orderId))
    .limit(1)

  return row ?? null
}

/** Look up an order by its public order number — used by confirmation pages. */
export async function getOrderByNumber(orderNumber: string) {
  const [row] = await db
    .select()
    .from(orders)
    .where(eq(orders.orderNumber, orderNumber))
    .limit(1)

  return row ?? null
}

/** A customer's orders, newest first. */
export async function getOrdersByCustomer(customerId: string) {
  return db
    .select({
      id: orders.id,
      orderNumber: orders.orderNumber,
      status: orders.status,
      packageSnapshot: orders.packageSnapshot,
      createdAt: orders.createdAt,
    })
    .from(orders)
    .where(eq(orders.customerId, customerId))
    .orderBy(desc(orders.createdAt))
}

/** Outlet fulfilment rows for an order. */
export async function getOrderOutlets(orderId: string) {
  return db
    .select({
      id: orderOutlets.id,
      status: orderOutlets.status,
      publishedUrl: orderOutlets.publishedUrl,
      notes: orderOutlets.notes,
      outletName: mediaPlatforms.name,
      outletRegion: mediaPlatforms.region,
    })
    .from(orderOutlets)
    .innerJoin(mediaPlatforms, eq(orderOutlets.mediaPlatformId, mediaPlatforms.id))
    .where(eq(orderOutlets.orderId, orderId))
    .orderBy(mediaPlatforms.name)
}

/** Full status timeline for an order. */
export async function getOrderStatusHistory(orderId: string) {
  return db
    .select({
      id: orderStatusHistory.id,
      fromStatus: orderStatusHistory.fromStatus,
      toStatus: orderStatusHistory.toStatus,
      note: orderStatusHistory.note,
      createdAt: orderStatusHistory.createdAt,
      changedByEmail: users.email,
    })
    .from(orderStatusHistory)
    .leftJoin(users, eq(orderStatusHistory.changedBy, users.id))
    .where(eq(orderStatusHistory.orderId, orderId))
    .orderBy(desc(orderStatusHistory.createdAt))
}

/** Payments recorded against an order. */
export async function getOrderPayments(orderId: string) {
  return db
    .select()
    .from(payments)
    .where(eq(payments.orderId, orderId))
    .orderBy(desc(payments.createdAt))
}

/** The generated publication report for an order, if one exists yet. */
export async function getPublicationReport(orderId: string) {
  const [row] = await db
    .select()
    .from(publicationReports)
    .where(eq(publicationReports.orderId, orderId))
    .limit(1)

  return row ?? null
}

/** Find a payment by its provider reference — used by the Paystack webhook. */
export async function getPaymentByReference(reference: string) {
  const [row] = await db
    .select()
    .from(payments)
    .where(eq(payments.providerReference, reference))
    .limit(1)

  return row ?? null
}

/** Outlet ids attached to a package — seeds `order_outlets` at purchase. */
export async function getPackageOutletIds(packageId: string): Promise<string[]> {
  const rows = await db
    .select({ id: packageMediaPlatforms.mediaPlatformId })
    .from(packageMediaPlatforms)
    .where(eq(packageMediaPlatforms.packageId, packageId))

  return rows.map((r) => r.id)
}

/** Guard against orphaned outlet references when seeding an order. */
export async function existingPlatformIds(ids: string[]): Promise<string[]> {
  if (ids.length === 0) return []
  const rows = await db
    .select({ id: mediaPlatforms.id })
    .from(mediaPlatforms)
    .where(inArray(mediaPlatforms.id, ids))
  return rows.map((r) => r.id)
}

import 'server-only'
import { and, asc, desc, eq, ilike, inArray, isNull, or, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { orderOutlets, orders, payments, users } from '@/lib/db/schema'
import type { SessionActor } from '@/lib/auth/dal'
import type { OrderStatus } from './orders'

// ---------------------------------------------------------------------------
// Queue filters
// ---------------------------------------------------------------------------

export type QueueFilter =
  | 'all'
  | 'needs_attention'
  | 'awaiting_payment'
  | 'in_review'
  | 'distribution'
  | 'completed'

/** Statuses behind each queue tab. `undefined` means no status filter. */
const QUEUE_STATUSES: Record<QueueFilter, OrderStatus[] | undefined> = {
  all: undefined,
  // Waiting on staff, not on the customer — this is the real work queue.
  needs_attention: ['submitted', 'under_review', 'payment_received'],
  awaiting_payment: ['pending_payment'],
  in_review: ['submitted', 'under_review', 'revision_requested'],
  distribution: [
    'approved',
    'scheduled',
    'distribution_in_progress',
    'partially_published',
  ],
  completed: ['completed', 'cancelled', 'refunded'],
}

export type AdminOrderRow = {
  id: string
  orderNumber: string
  status: OrderStatus
  packageSnapshot: {
    name?: string
    currency?: string
    pricing?: { totalCents: number }
  }
  customerName: string | null
  customerEmail: string | null
  guestName: string | null
  guestEmail: string | null
  assignedStaffId: string | null
  assignedStaffName: string | null
  publicationTitle: string | null
  createdAt: Date
  submittedAt: Date | null
  hasExtraRequirements: boolean
  outletCount: number
  publishedCount: number
  paymentStatus: string | null
}

export type AdminQueueOptions = {
  filter?: QueueFilter
  assigneeId?: string | 'unassigned'
  search?: string
}

/**
 * Order queue for staff.
 *
 * Editors are hard-scoped to orders assigned to them regardless of the filters
 * requested, so a crafted query string cannot widen an editor's view
 * (blueprint Section 7.6).
 */
export async function listOrdersForStaff(
  actor: SessionActor,
  options: AdminQueueOptions = {}
): Promise<AdminOrderRow[]> {
  const { filter = 'all', assigneeId, search } = options

  const conditions = []

  // Non-negotiable scope, applied before any user-supplied filter.
  if (actor.role === 'editor') {
    conditions.push(eq(orders.assignedStaffId, actor.id))
  }

  const statuses = QUEUE_STATUSES[filter]
  if (statuses) conditions.push(inArray(orders.status, statuses))

  if (assigneeId === 'unassigned') {
    conditions.push(isNull(orders.assignedStaffId))
  } else if (assigneeId) {
    conditions.push(eq(orders.assignedStaffId, assigneeId))
  }

  if (search?.trim()) {
    const term = `%${search.trim()}%`
    conditions.push(
      or(
        ilike(orders.orderNumber, term),
        ilike(orders.publicationTitle, term),
        ilike(orders.guestEmail, term),
        ilike(orders.guestName, term),
        ilike(orders.businessName, term)
      )!
    )
  }

  const staff = db.select().from(users).as('staff')

  const rows = await db
    .select({
      id: orders.id,
      orderNumber: orders.orderNumber,
      status: orders.status,
      packageSnapshot: orders.packageSnapshot,
      customerName: users.fullName,
      customerEmail: users.email,
      guestName: orders.guestName,
      guestEmail: orders.guestEmail,
      assignedStaffId: orders.assignedStaffId,
      assignedStaffName: staff.fullName,
      publicationTitle: orders.publicationTitle,
      createdAt: orders.createdAt,
      submittedAt: orders.submittedAt,
      hasExtraRequirements: sql<boolean>`${orders.extraRequirements} is not null and length(trim(${orders.extraRequirements})) > 0`,
      outletCount: sql<number>`(
        select count(*)::int from ${orderOutlets}
        where ${orderOutlets.orderId} = ${orders.id}
      )`,
      publishedCount: sql<number>`(
        select count(*)::int from ${orderOutlets}
        where ${orderOutlets.orderId} = ${orders.id}
          and ${orderOutlets.status} = 'published'
      )`,
      paymentStatus: sql<string | null>`(
        select ${payments.status} from ${payments}
        where ${payments.orderId} = ${orders.id}
        order by ${payments.createdAt} desc limit 1
      )`,
    })
    .from(orders)
    .leftJoin(users, eq(orders.customerId, users.id))
    .leftJoin(staff, eq(orders.assignedStaffId, staff.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(orders.createdAt))

  return rows as AdminOrderRow[]
}

/** Counts per queue tab, respecting the actor's scope. */
export async function orderQueueCounts(actor: SessionActor) {
  const scope = actor.role === 'editor' ? eq(orders.assignedStaffId, actor.id) : undefined

  const [row] = await db
    .select({
      all: sql<number>`count(*)::int`,
      needsAttention: sql<number>`count(*) filter (where ${orders.status} in ('submitted','under_review','payment_received'))::int`,
      awaitingPayment: sql<number>`count(*) filter (where ${orders.status} = 'pending_payment')::int`,
      inReview: sql<number>`count(*) filter (where ${orders.status} in ('submitted','under_review','revision_requested'))::int`,
      distribution: sql<number>`count(*) filter (where ${orders.status} in ('approved','scheduled','distribution_in_progress','partially_published'))::int`,
      completed: sql<number>`count(*) filter (where ${orders.status} in ('completed','cancelled','refunded'))::int`,
      unassigned: sql<number>`count(*) filter (where ${orders.assignedStaffId} is null and ${orders.status} not in ('completed','cancelled','refunded','pending_payment'))::int`,
    })
    .from(orders)
    .where(scope)

  return (
    row ?? {
      all: 0,
      needsAttention: 0,
      awaitingPayment: 0,
      inReview: 0,
      distribution: 0,
      completed: 0,
      unassigned: 0,
    }
  )
}

/** Staff members an order can be assigned to. */
export async function listAssignableStaff() {
  return db
    .select({
      id: users.id,
      fullName: users.fullName,
      email: users.email,
      role: users.role,
    })
    .from(users)
    .where(inArray(users.role, ['editor', 'super_admin']))
    .orderBy(asc(users.fullName))
}

/**
 * Full order for the staff detail view, scoped.
 *
 * Returns null when the order does not exist or is outside the actor's scope —
 * deliberately indistinguishable, so ids cannot be probed.
 */
export async function getOrderForStaff(orderId: string, actor: SessionActor) {
  const conditions = [eq(orders.id, orderId)]
  if (actor.role === 'editor') {
    conditions.push(eq(orders.assignedStaffId, actor.id))
  }

  const [row] = await db
    .select({
      order: orders,
      customerName: users.fullName,
      customerEmail: users.email,
    })
    .from(orders)
    .leftJoin(users, eq(orders.customerId, users.id))
    .where(and(...conditions))
    .limit(1)

  return row ?? null
}

/** Revenue and volume figures for the admin dashboard. */
export async function adminDashboardStats() {
  // "Awaiting confirmation" must only count money we are actually still
  // chasing. A cancelled or refunded order leaves its payment row `pending`,
  // and counting those kept the dashboard nagging about orders long since
  // closed.
  const [revenue] = await db
    .select({
      grossCents: sql<number>`coalesce(sum(${payments.amountCents}) filter (where ${payments.status} = 'successful'), 0)::int`,
      successfulCount: sql<number>`count(*) filter (where ${payments.status} = 'successful')::int`,
      pendingCents: sql<number>`coalesce(sum(${payments.amountCents}) filter (where ${payments.status} = 'pending' and ${orders.status} not in ('cancelled','refunded')), 0)::int`,
      pendingCount: sql<number>`count(*) filter (where ${payments.status} = 'pending' and ${orders.status} not in ('cancelled','refunded'))::int`,
    })
    .from(payments)
    .innerJoin(orders, eq(payments.orderId, orders.id))

  const [orderStats] = await db
    .select({
      total: sql<number>`count(*)::int`,
      active: sql<number>`count(*) filter (where ${orders.status} not in ('completed','cancelled','refunded'))::int`,
      completed: sql<number>`count(*) filter (where ${orders.status} = 'completed')::int`,
    })
    .from(orders)

  const [customerStats] = await db
    .select({ customers: sql<number>`count(*) filter (where ${users.role} = 'customer')::int` })
    .from(users)

  const completionRate =
    orderStats && orderStats.total > 0
      ? Math.round((orderStats.completed / orderStats.total) * 100)
      : 0

  return {
    grossCents: revenue?.grossCents ?? 0,
    successfulCount: revenue?.successfulCount ?? 0,
    pendingCents: revenue?.pendingCents ?? 0,
    pendingCount: revenue?.pendingCount ?? 0,
    totalOrders: orderStats?.total ?? 0,
    activeOrders: orderStats?.active ?? 0,
    completedOrders: orderStats?.completed ?? 0,
    customers: customerStats?.customers ?? 0,
    completionRate,
  }
}

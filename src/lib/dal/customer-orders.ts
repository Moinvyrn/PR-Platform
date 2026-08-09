import 'server-only'
import { and, asc, count, desc, eq, inArray, ne, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import {
  mediaPlatforms,
  orderFiles,
  orderMessages,
  orderOutlets,
  orderStatusHistory,
  orders,
  users,
} from '@/lib/db/schema'
import type { SessionActor } from '@/lib/auth/dal'
import type { OrderStatus, PackageSnapshot } from './orders'

// ---------------------------------------------------------------------------
// Workflow presentation
// ---------------------------------------------------------------------------

/** Customer-facing stages. Several statuses collapse into one visible step. */
export const WORKFLOW_STEPS = [
  { key: 'payment', label: 'Payment' },
  { key: 'materials', label: 'Materials' },
  { key: 'review', label: 'Editorial review' },
  { key: 'approval', label: 'Approval' },
  { key: 'distribution', label: 'Distribution' },
  { key: 'complete', label: 'Complete' },
] as const

export type WorkflowStepKey = (typeof WORKFLOW_STEPS)[number]['key']

const STATUS_TO_STEP: Record<OrderStatus, WorkflowStepKey> = {
  pending_payment: 'payment',
  payment_received: 'materials',
  submission_required: 'materials',
  submitted: 'review',
  under_review: 'review',
  revision_requested: 'review',
  approved: 'approval',
  scheduled: 'distribution',
  distribution_in_progress: 'distribution',
  partially_published: 'distribution',
  completed: 'complete',
  cancelled: 'complete',
  refunded: 'complete',
}

export function stepForStatus(status: OrderStatus): WorkflowStepKey {
  return STATUS_TO_STEP[status] ?? 'payment'
}

export function stepIndexForStatus(status: OrderStatus): number {
  const key = stepForStatus(status)
  return WORKFLOW_STEPS.findIndex((s) => s.key === key)
}

/** Human-readable status labels for customer-facing UI. */
export const STATUS_LABELS: Record<OrderStatus, string> = {
  pending_payment: 'Awaiting payment',
  payment_received: 'Payment received',
  submission_required: 'Materials needed',
  submitted: 'Materials submitted',
  under_review: 'Under editorial review',
  revision_requested: 'Revision requested',
  approved: 'Approved',
  scheduled: 'Scheduled',
  distribution_in_progress: 'Distribution in progress',
  partially_published: 'Partially published',
  completed: 'Completed',
  cancelled: 'Cancelled',
  refunded: 'Refunded',
}

/** Statuses where the customer still owes us something. */
export const ACTION_REQUIRED_STATUSES: OrderStatus[] = [
  'pending_payment',
  'submission_required',
  'revision_requested',
]

// ---------------------------------------------------------------------------
// Scoping
// ---------------------------------------------------------------------------

/**
 * Record-scope predicate. Customers see only their own orders; editors only
 * orders assigned to them; admins everything (blueprint Section 7.6).
 *
 * Returns undefined for unrestricted access, which callers pass straight to
 * `.where()`.
 */
function scopeFor(actor: SessionActor) {
  if (actor.role === 'super_admin') return undefined
  if (actor.role === 'editor') return eq(orders.assignedStaffId, actor.id)
  return eq(orders.customerId, actor.id)
}

// ---------------------------------------------------------------------------
// Reads
// ---------------------------------------------------------------------------

export type CustomerOrderRow = {
  id: string
  orderNumber: string
  status: OrderStatus
  packageSnapshot: PackageSnapshot & {
    pricing?: { subtotalCents: number; discountCents: number; totalCents: number }
  }
  publicationTitle: string | null
  createdAt: Date
  outletCount: number
  publishedCount: number
  unreadCount: number
}

/** Orders visible to this actor, newest first, optionally filtered by status. */
export async function listOrdersForActor(
  actor: SessionActor,
  statuses?: OrderStatus[]
): Promise<CustomerOrderRow[]> {
  const conditions = []
  const scope = scopeFor(actor)
  if (scope) conditions.push(scope)
  if (statuses && statuses.length > 0) conditions.push(inArray(orders.status, statuses))

  const rows = await db
    .select({
      id: orders.id,
      orderNumber: orders.orderNumber,
      status: orders.status,
      packageSnapshot: orders.packageSnapshot,
      publicationTitle: orders.publicationTitle,
      createdAt: orders.createdAt,
      outletCount: sql<number>`(
        select count(*)::int from ${orderOutlets}
        where ${orderOutlets.orderId} = ${orders.id}
      )`,
      publishedCount: sql<number>`(
        select count(*)::int from ${orderOutlets}
        where ${orderOutlets.orderId} = ${orders.id}
          and ${orderOutlets.status} = 'published'
      )`,
      // Messages from anyone else that this actor hasn't read.
      unreadCount: sql<number>`(
        select count(*)::int from ${orderMessages}
        where ${orderMessages.orderId} = ${orders.id}
          and ${orderMessages.readAt} is null
          and ${orderMessages.senderId} <> ${actor.id}
          and ${orderMessages.isInternalNote} = false
      )`,
    })
    .from(orders)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(orders.createdAt))

  return rows as CustomerOrderRow[]
}

/** Counts for the order list filter tabs. */
export async function orderCountsForActor(actor: SessionActor) {
  const scope = scopeFor(actor)

  const [row] = await db
    .select({
      total: count(),
      actionRequired: sql<number>`count(*) filter (where ${orders.status} in ('pending_payment','submission_required','revision_requested'))::int`,
      inProgress: sql<number>`count(*) filter (where ${orders.status} in ('submitted','under_review','approved','scheduled','distribution_in_progress','partially_published'))::int`,
      completed: sql<number>`count(*) filter (where ${orders.status} = 'completed')::int`,
    })
    .from(orders)
    .where(scope)

  return row ?? { total: 0, actionRequired: 0, inProgress: 0, completed: 0 }
}

/**
 * Full order detail, scoped. Returns null when the order does not exist *or*
 * the actor may not see it — the two are deliberately indistinguishable so the
 * endpoint cannot be used to probe for other customers' order ids.
 */
export async function getOrderDetailForActor(orderId: string, actor: SessionActor) {
  const conditions = [eq(orders.id, orderId)]
  const scope = scopeFor(actor)
  if (scope) conditions.push(scope)

  const [order] = await db
    .select()
    .from(orders)
    .where(and(...conditions))
    .limit(1)

  if (!order) return null

  const [outlets, history, files, messages] = await Promise.all([
    db
      .select({
        id: orderOutlets.id,
        status: orderOutlets.status,
        publishedUrl: orderOutlets.publishedUrl,
        notes: orderOutlets.notes,
        name: mediaPlatforms.name,
        region: mediaPlatforms.region,
      })
      .from(orderOutlets)
      .innerJoin(mediaPlatforms, eq(orderOutlets.mediaPlatformId, mediaPlatforms.id))
      .where(eq(orderOutlets.orderId, orderId))
      .orderBy(asc(mediaPlatforms.name)),

    db
      .select({
        id: orderStatusHistory.id,
        fromStatus: orderStatusHistory.fromStatus,
        toStatus: orderStatusHistory.toStatus,
        note: orderStatusHistory.note,
        createdAt: orderStatusHistory.createdAt,
      })
      .from(orderStatusHistory)
      .where(eq(orderStatusHistory.orderId, orderId))
      .orderBy(desc(orderStatusHistory.createdAt)),

    db
      .select()
      .from(orderFiles)
      .where(eq(orderFiles.orderId, orderId))
      .orderBy(desc(orderFiles.createdAt)),

    getOrderMessages(orderId, actor),
  ])

  return { order, outlets, history, files, messages }
}

/**
 * Messages on an order. Internal staff notes are filtered out for anyone who is
 * not staff, so a customer can never read them.
 */
export async function getOrderMessages(orderId: string, actor: SessionActor) {
  const isStaff = actor.role === 'super_admin' || actor.role === 'editor'

  const conditions = [eq(orderMessages.orderId, orderId)]
  if (!isStaff) conditions.push(eq(orderMessages.isInternalNote, false))

  return db
    .select({
      id: orderMessages.id,
      body: orderMessages.body,
      isInternalNote: orderMessages.isInternalNote,
      readAt: orderMessages.readAt,
      createdAt: orderMessages.createdAt,
      senderId: orderMessages.senderId,
      senderName: users.fullName,
      senderRole: users.role,
    })
    .from(orderMessages)
    .leftJoin(users, eq(orderMessages.senderId, users.id))
    .where(and(...conditions))
    .orderBy(asc(orderMessages.createdAt))
}

/** Recent message threads across all of an actor's orders. */
export async function listMessageThreadsForActor(actor: SessionActor) {
  const scope = scopeFor(actor)
  const isStaff = actor.role === 'super_admin' || actor.role === 'editor'

  const conditions = []
  if (scope) conditions.push(scope)
  if (!isStaff) conditions.push(eq(orderMessages.isInternalNote, false))

  return db
    .select({
      orderId: orders.id,
      orderNumber: orders.orderNumber,
      status: orders.status,
      packageSnapshot: orders.packageSnapshot,
      lastMessage: sql<string>`max(${orderMessages.body})`,
      lastAt: sql<Date>`max(${orderMessages.createdAt})`,
      messageCount: count(orderMessages.id),
      unreadCount: sql<number>`count(*) filter (where ${orderMessages.readAt} is null and ${orderMessages.senderId} <> ${actor.id})::int`,
    })
    .from(orders)
    .innerJoin(orderMessages, eq(orderMessages.orderId, orders.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .groupBy(orders.id)
    .orderBy(desc(sql`max(${orderMessages.createdAt})`))
}

/** Mark other people's messages on an order as read for this actor. */
export function markMessagesRead(orderId: string, actorId: string) {
  return db
    .update(orderMessages)
    .set({ readAt: new Date() })
    .where(
      and(
        eq(orderMessages.orderId, orderId),
        ne(orderMessages.senderId, actorId),
        sql`${orderMessages.readAt} is null`
      )
    )
}

import 'server-only'
import { and, desc, eq, ilike, inArray, or, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { supportTickets, users } from '@/lib/db/schema'

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export type SupportTicketListItem = {
  id: string
  subject: string
  message: string
  status: 'open' | 'in_progress' | 'resolved' | 'closed'
  customerId: string | null
  customerName: string | null
  guestName: string | null
  guestEmail: string | null
  assignedTo: string | null
  assignedToName: string | null
  createdAt: Date
  updatedAt: Date
}

export type TicketStatusFilter = 'open' | 'in_progress' | 'resolved' | 'closed' | 'all'

export type GetTicketsOptions = {
  search?: string
  status?: TicketStatusFilter
}

const assignee = { id: users.id, fullName: users.fullName }

const ticketColumns = {
  id: supportTickets.id,
  subject: supportTickets.subject,
  message: supportTickets.message,
  status: supportTickets.status,
  customerId: supportTickets.customerId,
  guestName: supportTickets.guestName,
  guestEmail: supportTickets.guestEmail,
  assignedTo: supportTickets.assignedTo,
  createdAt: supportTickets.createdAt,
  updatedAt: supportTickets.updatedAt,
}

/** List tickets for the admin inbox, newest first. */
export async function getSupportTickets(options: GetTicketsOptions = {}): Promise<SupportTicketListItem[]> {
  const { search, status = 'all' } = options

  const conditions = []
  if (status !== 'all') conditions.push(eq(supportTickets.status, status))
  if (search?.trim()) {
    const term = `%${search.trim()}%`
    conditions.push(
      or(
        ilike(supportTickets.subject, term),
        ilike(supportTickets.message, term),
        ilike(supportTickets.guestName, term),
        ilike(supportTickets.guestEmail, term)
      )!
    )
  }

  const customer = { id: users.id, fullName: users.fullName, email: users.email }

  const rows = await db
    .select({
      ...ticketColumns,
      customerName: customer.fullName,
      customerEmail: customer.email,
    })
    .from(supportTickets)
    .leftJoin(users, eq(supportTickets.customerId, users.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(supportTickets.createdAt))

  // Assigned-staff name needs a second lookup since a ticket can only join
  // `users` once above (that join is for the customer, not the assignee).
  const assignedIds = [...new Set(rows.map((r) => r.assignedTo).filter((id): id is string => Boolean(id)))]
  const assignees =
    assignedIds.length > 0
      ? await db.select(assignee).from(users).where(inArray(users.id, assignedIds))
      : []
  const assigneeNames = new Map(assignees.map((a) => [a.id, a.fullName]))

  return rows.map((row) => ({
    ...row,
    customerName: row.customerName ?? null,
    assignedToName: row.assignedTo ? (assigneeNames.get(row.assignedTo) ?? null) : null,
  }))
}

/** Single ticket lookup. */
export async function getSupportTicketById(id: string): Promise<SupportTicketListItem | null> {
  const [row] = await db
    .select({ ...ticketColumns, customerName: users.fullName })
    .from(supportTickets)
    .leftJoin(users, eq(supportTickets.customerId, users.id))
    .where(eq(supportTickets.id, id))
    .limit(1)

  if (!row) return null

  let assignedToName: string | null = null
  if (row.assignedTo) {
    const [staff] = await db.select(assignee).from(users).where(eq(users.id, row.assignedTo)).limit(1)
    assignedToName = staff?.fullName ?? null
  }

  return { ...row, customerName: row.customerName ?? null, assignedToName }
}

/** Counts for the admin inbox header. */
export async function getSupportTicketCounts() {
  const [row] = await db
    .select({
      total: sql<number>`count(*)::int`,
      open: sql<number>`count(*) filter (where ${supportTickets.status} = 'open')::int`,
      inProgress: sql<number>`count(*) filter (where ${supportTickets.status} = 'in_progress')::int`,
      resolved: sql<number>`count(*) filter (where ${supportTickets.status} = 'resolved')::int`,
      closed: sql<number>`count(*) filter (where ${supportTickets.status} = 'closed')::int`,
    })
    .from(supportTickets)

  return row ?? { total: 0, open: 0, inProgress: 0, resolved: 0, closed: 0 }
}

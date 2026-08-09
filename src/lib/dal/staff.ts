import 'server-only'
import { and, asc, count, desc, eq, ilike, inArray, ne, or, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { orders, staffPermissions, users } from '@/lib/db/schema'
import type { Role, StaffPermission } from '@/lib/auth/policy'

export type StaffMember = {
  id: string
  fullName: string
  email: string
  role: Role
  createdAt: Date
  grants: StaffPermission[]
  assignedOrderCount: number
}

export type DirectoryFilter = 'staff' | 'customers' | 'all'

/**
 * People directory for /admin/staff.
 *
 * Grants are aggregated per user so the page renders in two queries rather than
 * one per row.
 */
export async function listPeople(
  filter: DirectoryFilter = 'staff',
  search?: string
): Promise<StaffMember[]> {
  const conditions = []

  if (filter === 'staff') {
    conditions.push(inArray(users.role, ['super_admin', 'editor']))
  } else if (filter === 'customers') {
    conditions.push(inArray(users.role, ['customer', 'media_partner']))
  }

  if (search?.trim()) {
    const term = `%${search.trim()}%`
    conditions.push(or(ilike(users.fullName, term), ilike(users.email, term))!)
  }

  const rows = await db
    .select({
      id: users.id,
      fullName: users.fullName,
      email: users.email,
      role: users.role,
      createdAt: users.createdAt,
      assignedOrderCount: sql<number>`(
        select count(*)::int from ${orders}
        where ${orders.assignedStaffId} = ${users.id}
          and ${orders.status} not in ('completed','cancelled','refunded')
      )`,
    })
    .from(users)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(asc(users.fullName))

  if (rows.length === 0) return []

  const grants = await db
    .select({ userId: staffPermissions.userId, permission: staffPermissions.permission })
    .from(staffPermissions)
    .where(inArray(staffPermissions.userId, rows.map((r) => r.id)))

  const byUser = new Map<string, StaffPermission[]>()
  for (const g of grants) {
    const list = byUser.get(g.userId)
    const perm = g.permission as StaffPermission
    if (list) list.push(perm)
    else byUser.set(g.userId, [perm])
  }

  return rows.map((r) => ({
    ...r,
    role: r.role as Role,
    grants: byUser.get(r.id) ?? [],
  })) as StaffMember[]
}

/** One person with their grants, or null. */
export async function getPerson(userId: string): Promise<StaffMember | null> {
  const [row] = await db
    .select({
      id: users.id,
      fullName: users.fullName,
      email: users.email,
      role: users.role,
      createdAt: users.createdAt,
      assignedOrderCount: sql<number>`(
        select count(*)::int from ${orders}
        where ${orders.assignedStaffId} = ${users.id}
          and ${orders.status} not in ('completed','cancelled','refunded')
      )`,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1)

  if (!row) return null

  const grants = await db
    .select({ permission: staffPermissions.permission })
    .from(staffPermissions)
    .where(eq(staffPermissions.userId, userId))

  return {
    ...row,
    role: row.role as Role,
    grants: grants.map((g) => g.permission as StaffPermission),
  } as StaffMember
}

/** Headline counts for the directory. */
export async function peopleCounts() {
  const [row] = await db
    .select({
      admins: sql<number>`count(*) filter (where ${users.role} = 'super_admin')::int`,
      editors: sql<number>`count(*) filter (where ${users.role} = 'editor')::int`,
      customers: sql<number>`count(*) filter (where ${users.role} in ('customer','media_partner'))::int`,
      total: count(),
    })
    .from(users)

  return row ?? { admins: 0, editors: 0, customers: 0, total: 0 }
}

/**
 * How many admins exist besides this one.
 *
 * Used to refuse the demotion that would leave the platform with no
 * administrator and no way back in.
 */
export async function otherAdminCount(excludingUserId: string): Promise<number> {
  const [row] = await db
    .select({ n: count() })
    .from(users)
    .where(and(eq(users.role, 'super_admin'), ne(users.id, excludingUserId)))

  return row?.n ?? 0
}

/** Active orders still assigned to a person — blocks a clean demotion. */
export async function activeAssignmentCount(userId: string): Promise<number> {
  const [row] = await db
    .select({ n: count() })
    .from(orders)
    .where(
      and(
        eq(orders.assignedStaffId, userId),
        sql`${orders.status} not in ('completed','cancelled','refunded')`
      )
    )

  return row?.n ?? 0
}

/** Recent staff-management audit entries for the page footer. */
export async function recentStaffAudit(limit = 8) {
  const actor = db.select().from(users).as('actor')

  return db
    .select({
      id: sql<string>`al.id`,
      action: sql<string>`al.action`,
      metadata: sql<Record<string, unknown>>`al.metadata`,
      createdAt: sql<Date>`al.created_at`,
      actorName: actor.fullName,
    })
    .from(sql`audit_logs al`)
    .leftJoin(actor, sql`actor.id = al.actor_id`)
    .where(sql`al.target_type = 'user'`)
    .orderBy(desc(sql`al.created_at`))
    .limit(limit)
}

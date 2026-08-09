import 'server-only'
import { cache } from 'react'
import { redirect } from 'next/navigation'
import { auth, currentUser } from '@clerk/nextjs/server'
import { db } from '@/lib/db'
import { staffPermissions, users } from '@/lib/db/schema'
import { eq } from 'drizzle-orm'
import {
  type Role,
  type Permission,
  type StaffPermission,
  actorHasPermission,
  homePathForRole,
} from './policy'

// ---------------------------------------------------------------------------
// Session Actor type — minimal session data (blueprint Section 6.5)
// ---------------------------------------------------------------------------

export type SessionActor = {
  id: string          // DB user UUID
  clerkId: string     // Clerk user ID
  email: string
  fullName: string
  role: Role
  /**
   * Individual grants from `staff_permissions`. Always loaded with the actor so
   * permission checks never need a second round trip, and so a stale grant list
   * can't be passed in from a caller.
   */
  grants: StaffPermission[]
}

/**
 * Authoritative permission check for the current actor — role baseline plus
 * individual grants. Prefer this over `hasPermission`, which only knows roles.
 */
export function actorCan(actor: SessionActor, permission: Permission): boolean {
  return actorHasPermission(actor.role, actor.grants, permission)
}

// ---------------------------------------------------------------------------
// getCurrentActor — per-request cached actor resolution (blueprint Section 7.5)
// ---------------------------------------------------------------------------

const actorColumns = {
  id: users.id,
  clerkId: users.clerkId,
  email: users.email,
  fullName: users.fullName,
  role: users.role,
}

/**
 * Get the current authenticated actor from Clerk + DB.
 * Returns null if not authenticated.
 *
 * A Clerk session with no matching `users` row is provisioned on the spot as a
 * `customer`. Without this, anyone signing up (including via Google) would hold
 * a valid session that resolves to no actor, and every protected route would
 * bounce them back to sign-in forever.
 *
 * Role is still owned by the database — provisioning only ever grants the
 * lowest-privilege role, never one derived from anything the client controls.
 *
 * Uses React `cache` for per-request deduplication.
 * Never trust the client — always reload from DB.
 */
export const getCurrentActor = cache(async (): Promise<SessionActor | null> => {
  const { userId: clerkId } = await auth()
  if (!clerkId) return null

  const existing = await db
    .select(actorColumns)
    .from(users)
    .where(eq(users.clerkId, clerkId))
    .limit(1)

  if (existing.length > 0) return withGrants(existing[0])

  return provisionActor(clerkId)
})

type ActorRow = {
  id: string
  clerkId: string
  email: string
  fullName: string
  role: Role
}

/**
 * Attach the actor's individual `staff_permissions` grants.
 *
 * Super admins hold everything implicitly, so their grants are never queried —
 * one fewer round trip on the most common admin request.
 */
async function withGrants(row: ActorRow): Promise<SessionActor> {
  if (row.role === 'super_admin' || row.role === 'customer') {
    return { ...row, grants: [] }
  }

  const granted = await db
    .select({ permission: staffPermissions.permission })
    .from(staffPermissions)
    .where(eq(staffPermissions.userId, row.id))

  return { ...row, grants: granted.map((g) => g.permission as StaffPermission) }
}

/**
 * Create the `users` row for a Clerk account that does not have one yet.
 *
 * Two concurrent requests from a new user can both reach this, so the insert
 * ignores conflicts and the row is re-read afterwards — whichever request won
 * the race, both return the same actor.
 */
async function provisionActor(clerkId: string): Promise<SessionActor | null> {
  const clerkUser = await currentUser()

  const email =
    clerkUser?.primaryEmailAddress?.emailAddress ??
    clerkUser?.emailAddresses?.[0]?.emailAddress

  // Without an email there is nothing to key the account on.
  if (!email) {
    console.error(`[provisionActor] Clerk user ${clerkId} has no email address`)
    return null
  }

  const fullName =
    [clerkUser?.firstName, clerkUser?.lastName].filter(Boolean).join(' ').trim() ||
    email.split('@')[0]

  try {
    await db
      .insert(users)
      .values({
        clerkId,
        email,
        fullName,
        role: 'customer',
        emailVerified:
          clerkUser?.primaryEmailAddress?.verification?.status === 'verified',
      })
      .onConflictDoNothing()
  } catch (error) {
    // A duplicate email from a different Clerk id lands here; fall through and
    // let the re-read decide rather than failing the whole request.
    console.error('[provisionActor] insert failed', error)
  }

  const created = await db
    .select(actorColumns)
    .from(users)
    .where(eq(users.clerkId, clerkId))
    .limit(1)

  if (created.length === 0) {
    console.error(`[provisionActor] could not provision Clerk user ${clerkId}`)
    return null
  }

  return withGrants(created[0])
}

// ---------------------------------------------------------------------------
// requireActor — redirect to login if not authenticated
// ---------------------------------------------------------------------------

/**
 * Require an authenticated actor. Redirects to sign-in if not found.
 */
export async function requireActor(): Promise<SessionActor> {
  const actor = await getCurrentActor()
  if (!actor) redirect('/sign-in')
  return actor
}

// ---------------------------------------------------------------------------
// requireRole — redirect if actor doesn't have the required role
// ---------------------------------------------------------------------------

/**
 * Require a specific role. Redirects to the actor's home if role doesn't match.
 */
export async function requireRole(role: Role): Promise<SessionActor> {
  const actor = await requireActor()
  if (actor.role !== role && actor.role !== 'super_admin') {
    redirect(homePathForRole(actor.role))
  }
  return actor
}

// ---------------------------------------------------------------------------
// requirePermission — redirect if actor lacks permission (blueprint Section 7.5)
// ---------------------------------------------------------------------------

/**
 * Require a specific permission. Redirects to actor's home if denied.
 * 
 * For server actions / route handlers, use requirePermissionOrThrow instead
 * which returns 403 rather than redirecting.
 */
export async function requirePermission(
  permission: Permission
): Promise<SessionActor> {
  const actor = await requireActor()
  if (!actorCan(actor, permission)) {
    redirect(homePathForRole(actor.role))
  }
  return actor
}

/**
 * Require permission for route handlers / server actions.
 * Throws instead of redirecting — caller converts to 401/403 response.
 */
export async function requirePermissionOrThrow(
  permission: Permission
): Promise<SessionActor> {
  const actor = await getCurrentActor()
  if (!actor) {
    throw new AuthError('Authentication required', 401)
  }
  if (!actorCan(actor, permission)) {
    throw new AuthError('Insufficient permissions', 403)
  }
  return actor
}

// ---------------------------------------------------------------------------
// requireAdmin — shorthand for admin-only operations
// ---------------------------------------------------------------------------

export async function requireAdmin(): Promise<SessionActor> {
  return requireRole('super_admin')
}

/**
 * Gate for the `/admin` route group.
 *
 * Admits super admins, plus any editor holding at least one granted admin
 * permission — otherwise granting an editor `manage_packages` would show them a
 * Packages link that the layout then refuses.
 *
 * This is only the door. Every page inside still calls `requirePermission` for
 * the specific thing it does, so an editor granted `manage_packages` reaches
 * `/admin/packages` and is still turned away from `/admin/staff`.
 */
export async function requireBackOffice(): Promise<SessionActor> {
  const actor = await requireActor()

  if (actor.role === 'super_admin') return actor

  const hasAnyBackOfficeGrant =
    actor.role === 'editor' && actor.grants.length > 0

  if (!hasAnyBackOfficeGrant) {
    redirect(homePathForRole(actor.role))
  }

  return actor
}

// ---------------------------------------------------------------------------
// Auth Error class
// ---------------------------------------------------------------------------

export class AuthError extends Error {
  constructor(
    message: string,
    public statusCode: number = 403
  ) {
    super(message)
    this.name = 'AuthError'
  }
}

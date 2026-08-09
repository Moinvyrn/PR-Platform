'use server'

import { revalidatePath } from 'next/cache'
import { and, eq, inArray } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/lib/db'
import { auditLogs, staffPermissions, users } from '@/lib/db/schema'
import { requirePermission } from '@/lib/auth/dal'
import { STAFF_PERMISSIONS, type StaffPermission } from '@/lib/auth/policy'
import {
  activeAssignmentCount,
  getPerson,
  otherAdminCount,
} from '@/lib/dal/staff'
import {
  type ActionState,
  formErrorState,
  successState,
} from '@/lib/types/action-state'

/** Roles an admin may assign through the UI. */
const ASSIGNABLE_ROLES = ['customer', 'editor', 'super_admin'] as const

function revalidateStaff() {
  revalidatePath('/admin/staff')
  revalidatePath('/admin/orders')
}

// ---------------------------------------------------------------------------
// Role changes
// ---------------------------------------------------------------------------

const roleSchema = z.object({
  userId: z.string().uuid(),
  role: z.enum(ASSIGNABLE_ROLES),
})

/**
 * Change a person's role.
 *
 * Three guards beyond the permission check, each protecting against a way an
 * admin could lock themselves or the platform out:
 *
 *   - you cannot change your own role (no accidental self-demotion);
 *   - the last remaining admin cannot be demoted;
 *   - someone holding active order assignments cannot be demoted out of staff
 *     until that work is reassigned.
 *
 * Demoting out of staff also clears their grants, so a later re-promotion
 * starts from zero rather than silently restoring old access.
 */
export async function changeUserRole(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const actor = await requirePermission('staff.manage')

  const parsed = roleSchema.safeParse({
    userId: String(formData.get('userId') ?? ''),
    role: String(formData.get('role') ?? ''),
  })
  if (!parsed.success) return formErrorState('That role is not recognised.')
  const { userId, role } = parsed.data

  if (userId === actor.id) {
    return formErrorState(
      'You cannot change your own role. Ask another administrator.'
    )
  }

  const person = await getPerson(userId)
  if (!person) return formErrorState('That person could not be found.')
  if (person.role === role) return formErrorState(`They are already ${role}.`)

  if (person.role === 'super_admin' && (await otherAdminCount(userId)) === 0) {
    return formErrorState(
      'This is the only administrator. Promote someone else first.'
    )
  }

  const leavingStaff = role === 'customer'
  if (leavingStaff) {
    const active = await activeAssignmentCount(userId)
    if (active > 0) {
      return formErrorState(
        `They still have ${active} active order${active === 1 ? '' : 's'} assigned. Reassign that work first.`
      )
    }
  }

  try {
    await db.batch([
      db.update(users).set({ role }).where(eq(users.id, userId)),

      // Leaving staff drops every grant — no dormant access left behind.
      ...(leavingStaff
        ? [db.delete(staffPermissions).where(eq(staffPermissions.userId, userId))]
        : []),

      db.insert(auditLogs).values({
        actorId: actor.id,
        action: 'user.role_changed',
        targetType: 'user',
        targetId: userId,
        metadata: {
          email: person.email,
          fullName: person.fullName,
          from: person.role,
          to: role,
          grantsCleared: leavingStaff ? person.grants : undefined,
        },
      }),
    ] as never)
  } catch (error) {
    console.error('[changeUserRole]', error)
    return formErrorState('Could not change the role. Please try again.')
  }

  revalidateStaff()
  return successState(`${person.fullName} is now ${role.replace('_', ' ')}.`)
}

// ---------------------------------------------------------------------------
// Permission grants
// ---------------------------------------------------------------------------

const grantsSchema = z.object({
  userId: z.string().uuid(),
  permissions: z.array(z.enum(STAFF_PERMISSIONS)),
})

/**
 * Replace a staff member's grants with the submitted set.
 *
 * The form posts the full desired state, so this diffs against what is stored
 * and writes only the difference — keeping the audit entry to what actually
 * changed rather than a churn of delete-all/insert-all.
 */
export async function updateStaffPermissions(
  _previous: ActionState,
  formData: FormData
): Promise<ActionState> {
  const actor = await requirePermission('staff.manage')

  const parsed = grantsSchema.safeParse({
    userId: String(formData.get('userId') ?? ''),
    permissions: formData.getAll('permissions').map((p) => String(p)),
  })
  if (!parsed.success) return formErrorState('Those permissions are not recognised.')
  const { userId, permissions } = parsed.data

  const person = await getPerson(userId)
  if (!person) return formErrorState('That person could not be found.')

  if (person.role === 'customer' || person.role === 'media_partner') {
    return formErrorState('Make them an editor before granting permissions.')
  }

  if (person.role === 'super_admin') {
    return formErrorState(
      'Administrators already hold every permission — grants do not apply.'
    )
  }

  const current = new Set(person.grants)
  const desired = new Set(permissions as StaffPermission[])

  const toAdd = [...desired].filter((p) => !current.has(p))
  const toRemove = [...current].filter((p) => !desired.has(p))

  if (toAdd.length === 0 && toRemove.length === 0) {
    return successState('No changes to save.')
  }

  try {
    await db.batch([
      ...(toRemove.length > 0
        ? [
            db
              .delete(staffPermissions)
              .where(
                and(
                  eq(staffPermissions.userId, userId),
                  inArray(staffPermissions.permission, toRemove)
                )
              ),
          ]
        : []),

      ...(toAdd.length > 0
        ? [
            db.insert(staffPermissions).values(
              toAdd.map((permission) => ({
                userId,
                permission,
                grantedBy: actor.id,
              }))
            ),
          ]
        : []),

      db.insert(auditLogs).values({
        actorId: actor.id,
        action: 'user.permissions_changed',
        targetType: 'user',
        targetId: userId,
        metadata: {
          email: person.email,
          fullName: person.fullName,
          granted: toAdd,
          revoked: toRemove,
        },
      }),
    ] as never)
  } catch (error) {
    console.error('[updateStaffPermissions]', error)
    return formErrorState('Could not save permissions. Please try again.')
  }

  revalidateStaff()

  const parts = []
  if (toAdd.length > 0) parts.push(`granted ${toAdd.length}`)
  if (toRemove.length > 0) parts.push(`revoked ${toRemove.length}`)

  return successState(`${person.fullName}: ${parts.join(', ')}.`)
}

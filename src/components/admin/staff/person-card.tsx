'use client'

import { useActionState, useState } from 'react'
import { ChevronDown, Loader2, Shield, ShieldCheck, User } from 'lucide-react'
import { changeUserRole, updateStaffPermissions } from '@/lib/actions/staff'
import { idleActionState } from '@/lib/types/action-state'
import {
  STAFF_PERMISSIONS,
  STAFF_PERMISSION_LABELS,
  type StaffPermission,
} from '@/lib/auth/policy'
import type { StaffMember } from '@/lib/dal/staff'
import { formatDate } from '@/lib/utils'

type Props = {
  person: StaffMember
  isSelf: boolean
}

/**
 * Granular permission grants are hidden for now.
 *
 * Six of the nine grants unlock permissions whose admin pages do not exist yet,
 * so offering all nine looked broken — ticking a box changed nothing visible.
 * Editors are therefore scoped to their assigned orders only.
 *
 * The enforcement layer behind this is complete and still runs on every request
 * (see `actorHasPermission`). Flip this to `true` once `/admin/payments`,
 * `/admin/customers` and the rest exist, and the UI returns intact.
 */
const GRANTS_ENABLED = false

const ROLE_STYLE: Record<string, string> = {
  super_admin: 'bg-violet-50 border-violet-200 text-violet-700',
  editor: 'bg-green-light border-green/30 text-green',
  customer: 'bg-surface-muted border-border text-foreground-muted',
  media_partner: 'bg-surface-muted border-border text-foreground-muted',
}

const ROLE_LABEL: Record<string, string> = {
  super_admin: 'Administrator',
  editor: 'Editor',
  customer: 'Customer',
  media_partner: 'Media partner',
}

export function PersonCard({ person, isSelf }: Props) {
  const [roleState, roleAction, rolePending] = useActionState(
    changeUserRole,
    idleActionState
  )
  const [grantState, grantAction, grantPending] = useActionState(
    updateStaffPermissions,
    idleActionState
  )
  const [open, setOpen] = useState(false)

  const isStaff = person.role === 'editor' || person.role === 'super_admin'
  const isAdmin = person.role === 'super_admin'

  const message =
    roleState.status !== 'idle'
      ? roleState
      : grantState.status !== 'idle'
        ? grantState
        : null

  return (
    <li className="rounded-xl border border-border bg-surface-raised shadow-xs hover:shadow-sm transition-shadow overflow-hidden">
      <div className="flex items-start justify-between gap-4 p-5 flex-wrap">
        <div className="flex items-start gap-3 min-w-0">
          <span
            className="flex items-center justify-center w-10 h-10 rounded-lg bg-surface-muted shrink-0"
            aria-hidden="true"
          >
            {isAdmin ? (
              <ShieldCheck className="w-5 h-5 text-violet-600" />
            ) : person.role === 'editor' ? (
              <Shield className="w-5 h-5 text-green" />
            ) : (
              <User className="w-5 h-5 text-foreground-muted" />
            )}
          </span>

          <div className="min-w-0">
            <p className="font-medium text-ink truncate">
              {person.fullName}
              {isSelf && (
                <span className="ml-2 text-xs font-normal text-foreground-muted">
                  (you)
                </span>
              )}
            </p>
            <p className="text-sm text-foreground-muted truncate">{person.email}</p>
            <p className="text-xs text-foreground-muted mt-1">
              Joined {formatDate(person.createdAt)}
              {person.assignedOrderCount > 0 && (
                <>
                  {' · '}
                  <span className="tabular-nums">{person.assignedOrderCount}</span> active
                  assignment{person.assignedOrderCount === 1 ? '' : 's'}
                </>
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-xs font-medium ${
              ROLE_STYLE[person.role] ?? ROLE_STYLE.customer
            }`}
          >
            {ROLE_LABEL[person.role] ?? person.role}
          </span>

          {isStaff && !isAdmin && GRANTS_ENABLED && (
            <button
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-foreground-muted border border-border rounded-lg hover:bg-surface-muted hover:text-foreground transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
            >
              Permissions
              <span className="tabular-nums">({person.grants.length})</span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${open ? 'rotate-180' : ''}`}
                aria-hidden="true"
              />
            </button>
          )}
        </div>
      </div>

      {/* Role controls */}
      {!isSelf && (
        <div className="flex items-center gap-2 px-5 pb-4 flex-wrap">
          {(['customer', 'editor', 'super_admin'] as const)
            .filter((r) => r !== person.role)
            .map((role) => (
              <form key={role} action={roleAction}>
                <input type="hidden" name="userId" value={person.id} />
                <input type="hidden" name="role" value={role} />
                <button
                  type="submit"
                  disabled={rolePending}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-foreground-muted border border-border rounded-lg hover:bg-surface-muted hover:text-foreground transition-colors disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  {rolePending && (
                    <Loader2 className="w-3 h-3 animate-spin" aria-hidden="true" />
                  )}
                  {role === 'customer'
                    ? 'Remove from staff'
                    : role === 'editor'
                      ? 'Make editor'
                      : 'Make administrator'}
                </button>
              </form>
            ))}
        </div>
      )}

      {isSelf && (
        <p className="px-5 pb-4 text-xs text-foreground-muted">
          You cannot change your own role — ask another administrator.
        </p>
      )}

      {message && (
        <p
          role={message.status === 'error' ? 'alert' : 'status'}
          className={`mx-5 mb-4 px-3 py-2 rounded-lg border text-sm ${
            message.status === 'error'
              ? 'border-coral/30 bg-coral-light text-ink'
              : 'border-green/30 bg-green-light text-ink'
          }`}
        >
          {message.status === 'error' ? message.formError : message.message}
        </p>
      )}

      {isStaff && !isAdmin && !GRANTS_ENABLED && (
        <p className="px-5 pb-4 text-xs text-foreground-muted leading-relaxed">
          Editors work the orders assigned to them. Finer-grained permissions
          arrive with the payments, customers, and discounts screens.
        </p>
      )}

      {/* Grants */}
      {open && isStaff && !isAdmin && GRANTS_ENABLED && (
        <form action={grantAction} className="border-t border-border p-5 bg-surface-muted/30">
          <input type="hidden" name="userId" value={person.id} />

          <fieldset>
            <legend className="text-sm font-semibold text-ink mb-1">
              What {person.fullName.split(' ')[0]} can do
            </legend>
            <p className="text-xs text-foreground-muted mb-4">
              Editors can always view and work the orders assigned to them. These
              grants add access beyond that.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {STAFF_PERMISSIONS.map((permission: StaffPermission) => (
                <label
                  key={permission}
                  className="flex items-start gap-2.5 p-3 rounded-lg border border-border bg-surface-raised cursor-pointer hover:border-green/30 transition-colors has-[:checked]:border-green/50 has-[:checked]:bg-green/5"
                >
                  <input
                    type="checkbox"
                    name="permissions"
                    value={permission}
                    defaultChecked={person.grants.includes(permission)}
                    className="mt-0.5 w-4 h-4 rounded border-border accent-green focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                  />
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-foreground">
                      {STAFF_PERMISSION_LABELS[permission].label}
                    </span>
                    <span className="block text-xs text-foreground-muted leading-relaxed">
                      {STAFF_PERMISSION_LABELS[permission].description}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <button
            type="submit"
            disabled={grantPending}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-accent text-ink text-sm font-medium rounded-lg hover:bg-accent/90 transition-colors disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {grantPending && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
            Save permissions
          </button>
        </form>
      )}

      {isAdmin && (
        <p className="px-5 pb-4 text-xs text-foreground-muted">
          Administrators hold every permission implicitly.
        </p>
      )}
    </li>
  )
}

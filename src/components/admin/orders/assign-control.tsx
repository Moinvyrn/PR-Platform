'use client'

import { useActionState, useRef } from 'react'
import { assignOrder } from '@/lib/actions/order-management'
import { idleActionState } from '@/lib/types/action-state'

type Staff = { id: string; fullName: string; role: string }

/** Assign the staff member responsible. Submits on change — no extra button. */
export function AssignControl({
  orderId,
  staff,
  assignedStaffId,
}: {
  orderId: string
  staff: Staff[]
  assignedStaffId: string | null
}) {
  const [state, action, pending] = useActionState(assignOrder, idleActionState)
  const formRef = useRef<HTMLFormElement>(null)

  return (
    <form ref={formRef} action={action} className="space-y-2">
      <input type="hidden" name="orderId" value={orderId} />

      <label
        htmlFor="assign-staff"
        className="block text-sm font-medium text-foreground"
      >
        Assigned to
      </label>
      <select
        id="assign-staff"
        name="staffId"
        defaultValue={assignedStaffId ?? ''}
        disabled={pending}
        onChange={() => formRef.current?.requestSubmit()}
        className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-surface-raised text-foreground disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        <option value="">Unassigned</option>
        {staff.map((s) => (
          <option key={s.id} value={s.id}>
            {s.fullName} ({s.role === 'super_admin' ? 'admin' : s.role})
          </option>
        ))}
      </select>

      {pending && <p className="text-xs text-foreground-muted">Saving…</p>}
      {state.status === 'error' && (
        <p role="alert" className="text-xs text-coral">
          {state.formError}
        </p>
      )}
      {state.status === 'success' && (
        <p role="status" className="text-xs text-green">
          {state.message}
        </p>
      )}
    </form>
  )
}

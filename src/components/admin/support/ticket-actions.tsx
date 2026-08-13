'use client'

import { useActionState } from 'react'
import { CheckCircle2, Loader2, RotateCcw, UserCheck, UserX } from 'lucide-react'
import { assignTicketToSelf, changeTicketStatus } from '@/lib/actions/support'
import { idleActionState } from '@/lib/types/action-state'
import type { SupportTicketListItem } from '@/lib/dal/support'

type Props = {
  ticket: Pick<SupportTicketListItem, 'id' | 'status' | 'assignedTo'>
  currentActorId: string
}

const NEXT_STATUS: Record<SupportTicketListItem['status'], { label: string; to: SupportTicketListItem['status'] }> = {
  open: { label: 'Mark in progress', to: 'in_progress' },
  in_progress: { label: 'Mark resolved', to: 'resolved' },
  resolved: { label: 'Close', to: 'closed' },
  closed: { label: 'Reopen', to: 'open' },
}

const btn =
  'inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors disabled:opacity-60 disabled:pointer-events-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2'

export function TicketActions({ ticket, currentActorId }: Props) {
  const [statusState, statusAction, statusPending] = useActionState(changeTicketStatus, idleActionState)
  const [assignState, assignAction, assignPending] = useActionState(assignTicketToSelf, idleActionState)

  const next = NEXT_STATUS[ticket.status]
  const isMine = ticket.assignedTo === currentActorId

  return (
    <div className="flex flex-wrap items-center gap-2">
      {statusState.status === 'error' && (
        <span role="alert" className="text-xs text-coral">
          {statusState.formError}
        </span>
      )}
      {assignState.status === 'error' && (
        <span role="alert" className="text-xs text-coral">
          {assignState.formError}
        </span>
      )}

      <form action={statusAction}>
        <input type="hidden" name="id" value={ticket.id} />
        <input type="hidden" name="status" value={next.to} />
        <button
          type="submit"
          disabled={statusPending}
          className={`${btn} border-border text-foreground-muted hover:bg-surface-muted hover:text-foreground`}
        >
          {statusPending ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : ticket.status === 'closed' ? (
            <RotateCcw className="w-3.5 h-3.5" />
          ) : (
            <CheckCircle2 className="w-3.5 h-3.5" />
          )}
          {next.label}
        </button>
      </form>

      <form action={assignAction}>
        <input type="hidden" name="id" value={ticket.id} />
        <input type="hidden" name="unassign" value={isMine ? 'true' : 'false'} />
        <button
          type="submit"
          disabled={assignPending}
          className={`${btn} border-border text-foreground-muted hover:bg-surface-muted hover:text-foreground`}
        >
          {assignPending ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : isMine ? (
            <UserX className="w-3.5 h-3.5" />
          ) : (
            <UserCheck className="w-3.5 h-3.5" />
          )}
          {isMine ? 'Unassign' : 'Assign to me'}
        </button>
      </form>
    </div>
  )
}

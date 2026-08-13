'use client'

import { useActionState, useRef, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { changeOrderStatus } from '@/lib/actions/order-management'
import { idleActionState } from '@/lib/types/action-state'
import { ConfirmDialog } from '@/components/ui/confirm-dialog'
import type { TransitionDefinition } from '@/lib/workflow/transitions'

type Props = {
  orderId: string
  transitions: TransitionDefinition[]
}

/**
 * Status transition buttons.
 *
 * Transitions that require a note open a dialog first, so a staff member cannot
 * send an order back to the customer without saying why.
 */
export function StatusActions({ orderId, transitions }: Props) {
  const [state, action, pending] = useActionState(changeOrderStatus, idleActionState)
  const formRef = useRef<HTMLFormElement>(null)
  const [pendingTransition, setPendingTransition] = useState<TransitionDefinition | null>(
    null
  )
  const [note, setNote] = useState('')

  // Close the dialog once the action reports back.
  const [lastStatus, setLastStatus] = useState(state.status)
  if (lastStatus !== state.status) {
    setLastStatus(state.status)
    if (state.status === 'success') {
      setPendingTransition(null)
      setNote('')
    }
  }

  if (transitions.length === 0) {
    return (
      <p className="text-sm text-foreground-muted">
        This order has reached a final state — no further changes are possible.
      </p>
    )
  }

  const toneClass = (tone?: string) =>
    tone === 'positive'
      ? 'bg-green text-white hover:bg-green/90'
      : tone === 'danger'
        ? 'bg-surface-raised border border-coral/40 text-coral hover:bg-coral-light'
        : 'bg-accent text-ink hover:bg-accent/90'

  return (
    <div className="space-y-3">
      {state.status === 'error' && state.formError && (
        <p
          role="alert"
          className="px-3 py-2 rounded-lg border border-coral/30 bg-coral-light text-sm text-ink"
        >
          {state.formError}
        </p>
      )}
      {state.status === 'success' && state.message && (
        <p
          role="status"
          className="px-3 py-2 rounded-lg border border-green/30 bg-green-light text-sm text-ink"
        >
          {state.message}
        </p>
      )}

      {/* Submitted by the dialog for note-requiring moves, directly otherwise. */}
      <form ref={formRef} action={action}>
        <input type="hidden" name="orderId" value={orderId} />
        <input type="hidden" name="toStatus" value={pendingTransition?.to ?? ''} />
        <input type="hidden" name="note" value={note} />
      </form>

      <div className="flex flex-col gap-2">
        {transitions.map((t) => (
          <div key={t.to}>
            <button
              type="button"
              disabled={pending}
              onClick={() => {
                setPendingTransition(t)
                setNote('')
                if (!t.requiresNote) {
                  // Defer so the hidden inputs pick up the new status first.
                  requestAnimationFrame(() => formRef.current?.requestSubmit())
                }
              }}
              className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg transition-colors disabled:opacity-60 disabled:pointer-events-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${toneClass(t.tone)}`}
            >
              {pending && pendingTransition?.to === t.to && (
                <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
              )}
              {t.label}
            </button>
            <p className="mt-1 text-xs text-foreground-muted leading-relaxed">
              {t.description}
            </p>
          </div>
        ))}
      </div>

      <ConfirmDialog
        open={pendingTransition?.requiresNote === true}
        onOpenChange={(open) => {
          if (!open) setPendingTransition(null)
        }}
        tone={pendingTransition?.tone === 'danger' ? 'danger' : 'default'}
        title={pendingTransition?.label ?? ''}
        description={pendingTransition?.description}
        confirmLabel={pendingTransition?.label ?? 'Confirm'}
        pendingLabel="Saving…"
        pending={pending}
        onConfirm={() => formRef.current?.requestSubmit()}
      >
        <div className="mt-4">
          <label
            htmlFor="transition-note"
            className="block text-sm font-medium text-foreground mb-1.5"
          >
            Note <span className="text-coral" aria-hidden="true">*</span>
          </label>
          <textarea
            id="transition-note"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={3}
            maxLength={1000}
            placeholder="Explain what needs to change…"
            className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-surface-raised text-foreground placeholder:text-foreground-muted resize-y focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          />
          <p className="mt-1 text-xs text-foreground-muted">
            The customer sees this on their order timeline.
          </p>
        </div>
      </ConfirmDialog>
    </div>
  )
}

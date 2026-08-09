'use client'

import { useActionState, useState } from 'react'
import { Check, ExternalLink, Loader2 } from 'lucide-react'
import { updateOutletStatus } from '@/lib/actions/order-management'
import { idleActionState } from '@/lib/types/action-state'
import { OUTLET_STATUSES, outletStatusRequiresUrl, type OutletStatus } from '@/lib/workflow/transitions'

type Props = {
  orderId: string
  outlet: {
    id: string
    name: string
    region: string | null
    status: string
    publishedUrl: string | null
    notes: string | null
  }
}

/**
 * One outlet's fulfilment row. Expands to an editable form so staff can set the
 * status and paste the live URL without leaving the order.
 */
export function OutletRow({ orderId, outlet }: Props) {
  const [state, action, pending] = useActionState(updateOutletStatus, idleActionState)
  const [open, setOpen] = useState(false)
  const [status, setStatus] = useState<OutletStatus>(outlet.status as OutletStatus)

  // Collapse once the save succeeds.
  const [lastStatus, setLastStatus] = useState(state.status)
  if (lastStatus !== state.status) {
    setLastStatus(state.status)
    if (state.status === 'success') setOpen(false)
  }

  const needsUrl = outletStatusRequiresUrl(status)

  return (
    <li className="py-3 border-b border-border last:border-0">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="min-w-0">
          <p className="text-sm font-medium text-foreground truncate">{outlet.name}</p>
          <p className="text-xs text-foreground-muted">
            {outlet.region ?? '—'}
            {outlet.publishedUrl && (
              <>
                {' · '}
                <a
                  href={outlet.publishedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-gold-dark hover:underline"
                >
                  live article
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              </>
            )}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span
            className={`inline-flex items-center px-2 py-0.5 rounded-full border text-xs font-medium capitalize ${
              outlet.status === 'published'
                ? 'bg-green-light text-green border-green/30'
                : outlet.status === 'rejected'
                  ? 'bg-coral-light text-coral border-coral/30'
                  : outlet.status === 'pending'
                    ? 'bg-surface-muted text-foreground-muted border-border'
                    : 'bg-gold/10 text-gold-dark border-gold/30'
            }`}
          >
            {outlet.status}
          </span>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            className="px-2.5 py-1 text-xs font-medium text-foreground-muted border border-border rounded-lg hover:bg-surface-muted hover:text-foreground transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {open ? 'Cancel' : 'Update'}
          </button>
        </div>
      </div>

      {open && (
        <form action={action} className="mt-3 p-3 rounded-lg bg-surface-muted/50 space-y-3">
          <input type="hidden" name="orderId" value={orderId} />
          <input type="hidden" name="outletId" value={outlet.id} />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label
                htmlFor={`status-${outlet.id}`}
                className="block text-xs font-medium text-foreground mb-1"
              >
                Status
              </label>
              <select
                id={`status-${outlet.id}`}
                name="status"
                value={status}
                onChange={(e) => setStatus(e.target.value as OutletStatus)}
                className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-surface-raised text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                {OUTLET_STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor={`url-${outlet.id}`}
                className="block text-xs font-medium text-foreground mb-1"
              >
                Published URL{' '}
                {needsUrl && <span className="text-coral" aria-hidden="true">*</span>}
              </label>
              <input
                id={`url-${outlet.id}`}
                name="publishedUrl"
                type="url"
                defaultValue={outlet.publishedUrl ?? ''}
                placeholder="https://…"
                aria-invalid={state.fieldErrors?.publishedUrl ? true : undefined}
                className={`w-full px-3 py-2 text-sm rounded-lg border bg-surface-raised text-foreground placeholder:text-foreground-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${
                  state.fieldErrors?.publishedUrl ? 'border-coral' : 'border-border'
                }`}
              />
            </div>
          </div>

          <div>
            <label
              htmlFor={`notes-${outlet.id}`}
              className="block text-xs font-medium text-foreground mb-1"
            >
              Internal notes
            </label>
            <input
              id={`notes-${outlet.id}`}
              name="notes"
              type="text"
              maxLength={500}
              defaultValue={outlet.notes ?? ''}
              placeholder="Editor contact, rejection reason…"
              className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-surface-raised text-foreground placeholder:text-foreground-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
            />
          </div>

          {state.status === 'error' && (
            <p role="alert" className="text-xs text-coral">
              {state.fieldErrors?.publishedUrl?.[0] ?? state.formError}
            </p>
          )}

          <button
            type="submit"
            disabled={pending}
            className="inline-flex items-center gap-2 px-3 py-1.5 bg-ink text-paper text-xs font-medium rounded-lg hover:bg-ink/90 transition-colors disabled:opacity-60 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            {pending ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
            )}
            Save outlet
          </button>
        </form>
      )}
    </li>
  )
}

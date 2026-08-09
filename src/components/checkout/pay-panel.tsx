'use client'

import { useActionState } from 'react'
import { CreditCard, Loader2 } from 'lucide-react'
import { startPaystackPayment } from '@/lib/actions/payments'
import { idleActionState } from '@/lib/types/action-state'
import { formatCurrency } from '@/lib/utils'

type Props = {
  orderNumber: string
  amountCents: number
  currency: string
  configured: boolean
}

export function PayPanel({ orderNumber, amountCents, currency, configured }: Props) {
  const [state, action, pending] = useActionState(startPaystackPayment, idleActionState)

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="orderNumber" value={orderNumber} />

      {state.status === 'error' && state.formError && (
        <p
          role="alert"
          className="px-4 py-3 rounded-lg border border-coral/30 bg-coral-light text-sm text-ink"
        >
          {state.formError}
        </p>
      )}

      {!configured && (
        <p className="px-4 py-3 rounded-lg border border-gold/30 bg-gold/10 text-sm text-ink">
          Card payment isn&rsquo;t configured on this environment yet. Your order is
          saved — use the bank transfer details below, or contact us to pay by card.
        </p>
      )}

      <button
        type="submit"
        disabled={pending || !configured}
        className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 bg-ink text-paper text-sm font-medium rounded-lg hover:bg-ink/90 transition-colors disabled:opacity-60 disabled:pointer-events-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        {pending ? (
          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
        ) : (
          <CreditCard className="w-4 h-4" aria-hidden="true" />
        )}
        {pending
          ? 'Redirecting to Paystack…'
          : `Pay ${formatCurrency(amountCents, currency)}`}
      </button>

      <p className="text-xs text-center text-foreground-muted">
        You&rsquo;ll be redirected to Paystack to complete payment securely.
      </p>
    </form>
  )
}

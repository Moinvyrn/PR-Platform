'use client'

import { useActionState } from 'react'
import { CreditCard, Loader2 } from 'lucide-react'
import { startPaystackPayment, startFlutterwavePayment } from '@/lib/actions/payments'
import { idleActionState } from '@/lib/types/action-state'
import { formatCurrency } from '@/lib/utils'

type Props = {
  orderNumber: string
  amountCents: number
  currency: string
  provider: 'paystack' | 'flutterwave'
  configured: boolean
}

const PROVIDER_LABEL = { paystack: 'Paystack', flutterwave: 'Flutterwave' } as const

export function PayPanel({ orderNumber, amountCents, currency, provider, configured }: Props) {
  const startPayment = provider === 'flutterwave' ? startFlutterwavePayment : startPaystackPayment
  const [state, action, pending] = useActionState(startPayment, idleActionState)
  const label = PROVIDER_LABEL[provider]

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
        <p className="px-4 py-3 rounded-lg border border-green/30 bg-green/10 text-sm text-ink">
          Card payment isn&rsquo;t switched on yet. Your order is saved — contact our
          team quoting <strong className="font-mono">{orderNumber}</strong> and we&rsquo;ll
          arrange payment with you.
        </p>
      )}

      <button
        type="submit"
        disabled={pending || !configured}
        className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 bg-accent text-ink text-sm font-medium rounded-lg hover:bg-accent/90 transition-colors disabled:opacity-60 disabled:pointer-events-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        {pending ? (
          <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
        ) : (
          <CreditCard className="w-4 h-4" aria-hidden="true" />
        )}
        {pending
          ? `Redirecting to ${label}…`
          : `Pay ${formatCurrency(amountCents, currency)}`}
      </button>

      <p className="text-xs text-center text-foreground-muted">
        You&rsquo;ll be redirected to {label} to complete payment securely.
      </p>
    </form>
  )
}

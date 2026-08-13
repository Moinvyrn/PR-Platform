import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { AlertTriangle } from 'lucide-react'
import { confirmPayment } from '@/lib/payments/settle'

type SearchParams = Promise<Record<string, string | string[] | undefined>>

export const metadata: Metadata = {
  title: 'Confirming payment',
  robots: { index: false, follow: false },
}

/**
 * Paystack/Flutterwave redirect target.
 *
 * Landing here is not proof of payment, so the reference is verified against
 * the provider server-side before the order is advanced. The webhook does the
 * same work independently; whichever arrives first wins.
 */
export default async function CheckoutCallbackPage({
  searchParams,
}: {
  searchParams: SearchParams
}) {
  const query = await searchParams
  const pick = (value: string | string[] | undefined) =>
    Array.isArray(value) ? value[0] : value
  // Paystack appends `reference`/`trxref`; Flutterwave appends `tx_ref`.
  const reference = pick(query.reference) ?? pick(query.trxref) ?? pick(query.tx_ref)

  if (!reference) {
    return (
      <CallbackError
        title="Missing payment reference"
        message="We couldn't tell which order this payment belongs to."
      />
    )
  }

  const result = await confirmPayment(reference)

  if (result.ok && result.orderNumber) {
    redirect(`/checkout/success?order=${result.orderNumber}`)
  }

  return (
    <CallbackError
      title="Payment not confirmed"
      message={result.message}
      orderNumber={result.orderNumber}
    />
  )
}

function CallbackError({
  title,
  message,
  orderNumber,
}: {
  title: string
  message: string
  orderNumber?: string
}) {
  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-24 text-center">
      <div
        className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-coral-light mb-5"
        aria-hidden="true"
      >
        <AlertTriangle className="w-7 h-7 text-coral" />
      </div>

      <h1
        className="text-2xl font-bold text-ink tracking-tight mb-3"
        style={{ fontFamily: 'var(--font-display)' }}
      >
        {title}
      </h1>
      <p className="text-foreground-muted leading-relaxed mb-8">{message}</p>

      <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
        <Link
          href="/packages"
          className="px-5 py-2.5 text-sm font-medium text-foreground border border-border rounded-lg hover:bg-surface-muted transition-colors"
        >
          Back to packages
        </Link>
        <Link
          href="/contact"
          className="px-5 py-2.5 bg-accent text-ink text-sm font-medium rounded-lg hover:bg-accent/90 transition-colors"
        >
          Contact support
        </Link>
      </div>

      {orderNumber && (
        <p className="mt-6 text-sm text-foreground-muted">
          Your order reference:{' '}
          <strong className="font-mono text-foreground">{orderNumber}</strong>
        </p>
      )}
    </div>
  )
}

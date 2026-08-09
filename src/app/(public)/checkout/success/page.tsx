import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { CheckCircle2, Clock, FileUp, Mail } from 'lucide-react'
import { getOrderByNumber, getOrderPayments } from '@/lib/dal/orders'
import { formatCurrency } from '@/lib/utils'

type SearchParams = Promise<Record<string, string | string[] | undefined>>

export const metadata: Metadata = {
  title: 'Order confirmed',
  robots: { index: false, follow: false },
}

export default async function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: SearchParams
}) {
  const query = await searchParams
  const orderNumber = Array.isArray(query.order) ? query.order[0] : query.order
  if (!orderNumber) notFound()

  const order = await getOrderByNumber(orderNumber)
  if (!order) notFound()

  const [payment] = await getOrderPayments(order.id)
  const snapshot = order.packageSnapshot as {
    name?: string
    outlets?: unknown[]
    deliveryDaysMin?: number | null
    deliveryDaysMax?: number | null
  }

  const awaitingTransfer =
    payment?.provider === 'bank_transfer' && order.status === 'pending_payment'

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
      <div className="text-center mb-10">
        <div
          className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-green-light mb-5"
          aria-hidden="true"
        >
          <CheckCircle2 className="w-8 h-8 text-green" />
        </div>

        <h1
          className="text-3xl lg:text-4xl font-bold text-ink tracking-tight mb-3"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          {awaitingTransfer ? 'Order received' : 'Payment confirmed'}
        </h1>
        <p className="text-foreground-muted leading-relaxed">
          {awaitingTransfer
            ? 'We’ll confirm your bank transfer and email you as soon as your order starts.'
            : 'Your order is confirmed and our editorial team has been notified.'}
        </p>

        <p className="mt-5 inline-block px-4 py-2 rounded-lg bg-surface-muted">
          <span className="text-sm text-foreground-muted">Order number </span>
          <strong className="font-mono text-ink">{order.orderNumber}</strong>
        </p>
      </div>

      {/* Summary */}
      <div className="p-6 rounded-xl border border-border bg-surface-raised mb-6">
        <h2 className="text-base font-semibold text-ink mb-4">Order summary</h2>
        <dl className="space-y-3 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-foreground-muted">Package</dt>
            <dd className="text-foreground font-medium">{snapshot.name ?? '—'}</dd>
          </div>
          {Array.isArray(snapshot.outlets) && snapshot.outlets.length > 0 && (
            <div className="flex justify-between gap-4">
              <dt className="text-foreground-muted">Outlets</dt>
              <dd className="text-foreground tabular-nums">{snapshot.outlets.length}</dd>
            </div>
          )}
          {snapshot.deliveryDaysMin != null && snapshot.deliveryDaysMax != null && (
            <div className="flex justify-between gap-4">
              <dt className="text-foreground-muted">Delivery</dt>
              <dd className="text-foreground tabular-nums">
                {snapshot.deliveryDaysMin}–{snapshot.deliveryDaysMax} business days
              </dd>
            </div>
          )}
          {payment && (
            <div className="flex justify-between gap-4 pt-3 border-t border-border">
              <dt className="font-semibold text-ink">
                {awaitingTransfer ? 'Amount due' : 'Paid'}
              </dt>
              <dd className="font-bold text-ink tabular-nums">
                {formatCurrency(payment.amountCents, payment.currency)}
              </dd>
            </div>
          )}
        </dl>
      </div>

      {/* What happens next */}
      <div className="p-6 rounded-xl border border-border bg-surface-raised">
        <h2 className="text-base font-semibold text-ink mb-4">What happens next</h2>
        <ol className="space-y-4">
          {[
            {
              icon: Mail,
              title: 'Confirmation email',
              body: `We've sent your order details to your email address.`,
            },
            {
              icon: FileUp,
              title: 'Send us your materials',
              body: 'Upload your press release, logo, and images so our editors can begin.',
            },
            {
              icon: Clock,
              title: 'Editorial review and distribution',
              body: 'We review, get your approval, then submit to every outlet in your package.',
            },
          ].map((step, index) => (
            <li key={step.title} className="flex items-start gap-4">
              <span
                className="flex items-center justify-center w-8 h-8 rounded-lg bg-surface-muted shrink-0 text-sm font-semibold text-foreground-muted tabular-nums"
                aria-hidden="true"
              >
                {index + 1}
              </span>
              <span>
                <span className="block text-sm font-medium text-foreground">
                  {step.title}
                </span>
                <span className="block text-sm text-foreground-muted mt-0.5 leading-relaxed">
                  {step.body}
                </span>
              </span>
            </li>
          ))}
        </ol>
      </div>

      <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3">
        <Link
          href="/dashboard"
          className="px-5 py-2.5 bg-ink text-paper text-sm font-medium rounded-lg hover:bg-ink/90 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          Go to dashboard
        </Link>
        <Link
          href="/packages"
          className="px-5 py-2.5 text-sm font-medium text-foreground border border-border rounded-lg hover:bg-surface-muted transition-colors"
        >
          Browse packages
        </Link>
      </div>

      <p className="mt-6 text-sm text-center text-foreground-muted">
        Keep your order number handy —{' '}
        <Link href="/contact" className="text-gold-dark hover:underline">
          contact us
        </Link>{' '}
        if you have questions.
      </p>
    </div>
  )
}

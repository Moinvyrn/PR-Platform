import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { Building2, CheckCircle2, Copy, Landmark } from 'lucide-react'
import { getOrderByNumber, getOrderPayments } from '@/lib/dal/orders'
import { getPlatformSettings } from '@/lib/dal/settings'
import { isPaystackConfigured } from '@/lib/payments/paystack'
import { isFlutterwaveConfigured } from '@/lib/payments/flutterwave'
import { PayPanel } from '@/components/checkout/pay-panel'
import { formatCurrency } from '@/lib/utils'

type Params = Promise<{ slug: string }>
type SearchParams = Promise<Record<string, string | string[] | undefined>>

export const metadata: Metadata = {
  title: 'Payment',
  robots: { index: false, follow: false },
}

export default async function PayPage({
  params,
  searchParams,
}: {
  params: Params
  searchParams: SearchParams
}) {
  // `slug` only keeps the URL readable — the order number is what identifies
  // the record, so the route param is intentionally unused here.
  await params
  const query = await searchParams
  const orderNumber = Array.isArray(query.order) ? query.order[0] : query.order

  if (!orderNumber) notFound()

  const order = await getOrderByNumber(orderNumber)
  if (!order) notFound()

  // Already paid — send them to the confirmation rather than a dead payment page.
  if (order.status !== 'pending_payment') {
    redirect(`/checkout/success?order=${order.orderNumber}`)
  }

  const [payment] = await getOrderPayments(order.id)
  if (!payment) notFound()

  const snapshot = order.packageSnapshot as {
    name?: string
    pricing?: { subtotalCents: number; discountCents: number; totalCents: number }
    priceCentsUsd?: number | null
  }

  const isBankTransfer = payment.provider === 'bank_transfer'
  const settings = await getPlatformSettings()

  return (
    <div className="max-w-2xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-20">
      <div className="flex items-center gap-2 text-sm text-green mb-6">
        <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
        Order created
      </div>

      <h1
        className="text-3xl lg:text-4xl font-bold text-ink tracking-tight mb-2"
        style={{ fontFamily: 'var(--font-display)' }}
      >
        {isBankTransfer ? 'Complete your bank transfer' : 'Complete your payment'}
      </h1>
      <p className="text-foreground-muted mb-8 leading-relaxed">
        Your order{' '}
        <strong className="font-mono text-foreground">{order.orderNumber}</strong> is
        saved. It starts as soon as payment is confirmed.
      </p>

      {/* Summary */}
      <div className="p-6 rounded-xl border border-border bg-surface-raised mb-6">
        <dl className="space-y-2 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-foreground-muted">{snapshot.name ?? 'Package'}</dt>
            <dd className="tabular-nums text-foreground">
              {formatCurrency(snapshot.pricing?.subtotalCents ?? payment.amountCents, payment.currency)}
            </dd>
          </div>
          {(snapshot.pricing?.discountCents ?? 0) > 0 && (
            <div className="flex justify-between gap-4">
              <dt className="text-green">Discount</dt>
              <dd className="tabular-nums text-green">
                −{formatCurrency(snapshot.pricing!.discountCents, payment.currency)}
              </dd>
            </div>
          )}
          <div className="flex justify-between gap-4 pt-2 border-t border-border">
            <dt className="font-semibold text-ink">Amount due</dt>
            <dd className="text-xl font-bold text-ink tabular-nums">
              {formatCurrency(payment.amountCents, payment.currency)}
            </dd>
          </div>
          {snapshot.priceCentsUsd && (
            <div className="flex justify-between gap-4">
              <dt className="text-foreground-muted">≈ USD equivalent</dt>
              <dd className="tabular-nums text-foreground-muted">
                {formatCurrency(snapshot.priceCentsUsd, 'USD', 'en-US')}
              </dd>
            </div>
          )}
        </dl>
      </div>

      {isBankTransfer ? (
        <BankTransferInstructions
          orderNumber={order.orderNumber}
          amountCents={payment.amountCents}
          currency={payment.currency}
          account={{
            bank: settings.bankName,
            accountName: settings.bankAccountName,
            accountNumber: settings.bankAccountNumber,
          }}
        />
      ) : (
        <PayPanel
          orderNumber={order.orderNumber}
          amountCents={payment.amountCents}
          currency={payment.currency}
          provider={payment.provider === 'flutterwave' ? 'flutterwave' : 'paystack'}
          configured={
            payment.provider === 'flutterwave'
              ? await isFlutterwaveConfigured()
              : await isPaystackConfigured()
          }
        />
      )}

      <p className="mt-8 text-sm text-center text-foreground-muted">
        Need help?{' '}
        <Link href="/contact" className="text-green hover:underline">
          Contact our team
        </Link>{' '}
        and quote your order number.
      </p>
    </div>
  )
}

function BankTransferInstructions({
  orderNumber,
  amountCents,
  currency,
  account,
}: {
  orderNumber: string
  amountCents: number
  currency: string
  account: { bank: string | null; accountName: string | null; accountNumber: string | null }
}) {
  // Bank details come from Admin → Settings. If they haven't been filled in
  // yet, say so plainly rather than showing a fake account number a customer
  // might actually try to pay into.
  if (!account.bank || !account.accountName || !account.accountNumber) {
    return (
      <div className="p-6 rounded-xl border border-coral/30 bg-coral-light">
        <h2 className="text-base font-semibold text-ink mb-2">
          Bank transfer isn&rsquo;t available right now
        </h2>
        <p className="text-sm text-ink leading-relaxed">
          Our account details haven&rsquo;t been published yet. Please choose another
          payment method, or{' '}
          <Link href="/contact" className="text-green hover:underline">
            contact our team
          </Link>{' '}
          quoting order <strong className="font-medium">{orderNumber}</strong> and
          we&rsquo;ll send them to you directly.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div className="p-6 rounded-xl border border-border bg-surface-raised">
        <h2 className="flex items-center gap-2 text-base font-semibold text-ink mb-4">
          <Landmark className="w-5 h-5 text-foreground-muted" aria-hidden="true" />
          Transfer details
        </h2>

        <dl className="space-y-3 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-foreground-muted">Bank</dt>
            <dd className="text-foreground font-medium">{account.bank}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-foreground-muted">Account name</dt>
            <dd className="text-foreground font-medium">{account.accountName}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-foreground-muted">Account number</dt>
            <dd className="text-foreground font-mono font-medium">
              {account.accountNumber}
            </dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt className="text-foreground-muted">Amount</dt>
            <dd className="text-foreground font-semibold tabular-nums">
              {formatCurrency(amountCents, currency)}
            </dd>
          </div>
          <div className="flex justify-between gap-4 pt-3 border-t border-border">
            <dt className="text-foreground-muted flex items-center gap-1.5">
              <Copy className="w-3.5 h-3.5" aria-hidden="true" />
              Payment reference
            </dt>
            <dd className="text-ink font-mono font-semibold">{orderNumber}</dd>
          </div>
        </dl>
      </div>

      <div className="flex items-start gap-3 p-4 rounded-lg border border-green/30 bg-green/10 text-sm text-ink">
        <Building2 className="w-5 h-5 shrink-0 mt-0.5 text-green" aria-hidden="true" />
        <p className="leading-relaxed">
          Use <strong className="font-mono">{orderNumber}</strong> as the transfer
          reference so we can match your payment. We verify transfers manually and
          email you once your order starts — usually within one business day.
        </p>
      </div>

      <Link
        href={`/checkout/success?order=${orderNumber}`}
        className="w-full inline-flex items-center justify-center px-5 py-3 bg-accent text-ink text-sm font-medium rounded-lg hover:bg-accent/90 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
      >
        I&rsquo;ve made the transfer
      </Link>
    </div>
  )
}

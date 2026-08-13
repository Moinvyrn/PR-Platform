import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Check, Clock, Globe, Lock } from 'lucide-react'
import { getPackageBySlug } from '@/lib/dal/packages'
import { getCurrentActor } from '@/lib/auth/dal'
import { getPlatformSettings } from '@/lib/dal/settings'
import { getUsdToNgnRate, ngnCentsToUsdCents } from '@/lib/currency/exchange-rate'
import { CheckoutForm } from '@/components/checkout/checkout-form'
import { formatCurrency } from '@/lib/utils'

type Params = Promise<{ slug: string }>

export const metadata: Metadata = {
  title: 'Checkout',
  description: 'Complete your press release distribution order.',
  robots: { index: false, follow: false },
}

export default async function CheckoutPage({ params }: { params: Params }) {
  const { slug } = await params

  const pkg = await getPackageBySlug(slug)
  if (!pkg) notFound()

  const actor = await getCurrentActor()
  const settings = await getPlatformSettings()
  const usdRate = await getUsdToNgnRate()
  const subtotalCents = pkg.discountedPriceCents ?? pkg.priceCents
  const priceCentsUsd =
    usdRate && pkg.currency === 'NGN' ? ngnCentsToUsdCents(subtotalCents, usdRate) : null

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-16">
      <nav aria-label="Breadcrumb" className="mb-8">
        <ol className="flex items-center gap-2 text-sm text-foreground-muted">
          <li>
            <Link href="/packages" className="hover:text-foreground transition-colors">
              Packages
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li>
            <Link
              href={`/packages/${pkg.slug}`}
              className="hover:text-foreground transition-colors"
            >
              {pkg.name}
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="text-foreground font-medium">Checkout</li>
        </ol>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-12">
        {/* Form */}
        <div className="lg:col-span-2">
          <h1
            className="text-3xl lg:text-4xl font-bold text-ink tracking-tight mb-2"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Complete your order
          </h1>
          <p className="text-foreground-muted mb-8 leading-relaxed">
            {actor
              ? 'Confirm your details and choose how you want to pay.'
              : 'No account needed — you can order as a guest. We’ll email your order updates.'}
          </p>

          <CheckoutForm
            packageSlug={pkg.slug}
            packageName={pkg.name}
            subtotalCents={subtotalCents}
            currency={pkg.currency}
            priceCentsUsd={priceCentsUsd}
            actor={actor ? { fullName: actor.fullName, email: actor.email } : null}
            settings={settings}
          />
        </div>

        {/* Order summary */}
        <aside className="lg:col-span-1 order-first lg:order-last">
          <div className="lg:sticky lg:top-24 p-6 rounded-xl border border-border bg-surface-raised">
            <h2 className="text-base font-semibold text-ink mb-4">Order summary</h2>

            <div className="pb-4 mb-4 border-b border-border">
              <p className="font-medium text-ink">{pkg.name}</p>
              {pkg.categoryName && (
                <p className="text-sm text-foreground-muted mt-0.5">{pkg.categoryName}</p>
              )}
            </div>

            <dl className="space-y-3 text-sm mb-4">
              {pkg.outlets.length > 0 && (
                <div className="flex items-center gap-2">
                  <Globe className="w-4 h-4 text-foreground-muted shrink-0" aria-hidden="true" />
                  <dt className="sr-only">Outlets</dt>
                  <dd className="text-foreground">
                    <strong className="tabular-nums">{pkg.outlets.length}</strong> media
                    outlets
                  </dd>
                </div>
              )}
              {pkg.deliveryDaysMin !== null && pkg.deliveryDaysMax !== null && (
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-foreground-muted shrink-0" aria-hidden="true" />
                  <dt className="sr-only">Delivery</dt>
                  <dd className="text-foreground tabular-nums">
                    {pkg.deliveryDaysMin}–{pkg.deliveryDaysMax} business days
                  </dd>
                </div>
              )}
            </dl>

            {pkg.discountedPriceCents && (
              <p className="text-sm text-foreground-muted mb-1">
                <span className="line-through tabular-nums">
                  {formatCurrency(pkg.priceCents, pkg.currency)}
                </span>{' '}
                <span className="text-green font-medium">
                  save {formatCurrency(pkg.priceCents - pkg.discountedPriceCents, pkg.currency)}
                </span>
              </p>
            )}

            <p className="text-2xl font-bold text-ink tabular-nums">
              {formatCurrency(subtotalCents, pkg.currency)}
            </p>
            {priceCentsUsd && (
              <p className="text-sm text-foreground-muted tabular-nums">
                ≈ {formatCurrency(priceCentsUsd, 'USD', 'en-US')}
              </p>
            )}

            {pkg.features.length > 0 && (
              <ul className="mt-5 pt-5 border-t border-border space-y-2">
                {pkg.features.slice(0, 5).map((feature) => (
                  <li
                    key={feature}
                    className="flex items-start gap-2 text-sm text-foreground-muted"
                  >
                    <Check className="w-4 h-4 text-green shrink-0 mt-0.5" aria-hidden="true" />
                    {feature}
                  </li>
                ))}
              </ul>
            )}

            <p className="mt-5 pt-5 border-t border-border flex items-start gap-2 text-xs text-foreground-muted leading-relaxed">
              <Lock className="w-3.5 h-3.5 shrink-0 mt-0.5" aria-hidden="true" />
              Payment is processed securely by our payment partners. We never store
              your card details.
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}

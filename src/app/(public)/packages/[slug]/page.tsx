import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowRight, BadgeCheck, Check, Clock, Globe, ShieldCheck, Tag } from 'lucide-react'
import { getPackageBySlug, getPackages } from '@/lib/dal/packages'
import { getUsdToNgnRate, ngnCentsToUsdCents } from '@/lib/currency/exchange-rate'
import { formatCurrency } from '@/lib/utils'

type Params = Promise<{ slug: string }>

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params
  const pkg = await getPackageBySlug(slug)

  if (!pkg) return { title: 'Package not found' }

  return {
    title: pkg.name,
    description:
      pkg.description ??
      `${pkg.name} — press release distribution across ${pkg.outlets.length} verified media outlets.`,
    openGraph: {
      title: pkg.name,
      description: pkg.description ?? undefined,
      type: 'website',
    },
  }
}

export default async function PackageDetailPage({ params }: { params: Params }) {
  const { slug } = await params

  // getPackageBySlug filters out inactive and archived packages, so a hidden
  // package 404s for the public even though admins can still see it.
  const pkg = await getPackageBySlug(slug)
  if (!pkg) notFound()

  const [related, usdRate] = await Promise.all([
    getPackages({ categorySlug: pkg.categorySlug ?? 'all', sort: 'price_asc' }).then((all) =>
      all.filter((p) => p.id !== pkg.id).slice(0, 3)
    ),
    getUsdToNgnRate(),
  ])

  const savings = pkg.discountedPriceCents
    ? pkg.priceCents - pkg.discountedPriceCents
    : null

  // Group outlets by region for a scannable list.
  const byRegion = new Map<string, typeof pkg.outlets>()
  for (const outlet of pkg.outlets) {
    const key = outlet.region ?? 'Other'
    const list = byRegion.get(key)
    if (list) list.push(outlet)
    else byRegion.set(key, [outlet])
  }

  return (
    <>
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8"
      >
        <ol className="flex items-center gap-2 text-sm text-foreground-muted">
          <li>
            <Link href="/packages" className="hover:text-foreground transition-colors">
              Packages
            </Link>
          </li>
          <li aria-hidden="true">/</li>
          <li className="text-foreground font-medium truncate">{pkg.name}</li>
        </ol>
      </nav>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 lg:gap-12">
          {/* ---------------------------------------------------------- */}
          {/* Main column                                                */}
          {/* ---------------------------------------------------------- */}
          <div className="lg:col-span-2 space-y-10 order-2 lg:order-1">
            <header>
              {pkg.isFeatured && (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-green/10 border border-green/20 text-green text-xs font-medium mb-4">
                  Popular
                </span>
              )}
              <h1
                className="text-4xl lg:text-5xl font-bold text-ink tracking-tight leading-tight text-balance"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                {pkg.name}
              </h1>
              {pkg.description && (
                <p className="mt-4 text-lg text-foreground-muted leading-relaxed text-pretty">
                  {pkg.description}
                </p>
              )}

              <dl className="mt-6 flex flex-wrap gap-x-8 gap-y-3 text-sm">
                {pkg.outlets.length > 0 && (
                  <div className="flex items-center gap-2">
                    <Globe className="w-4 h-4 text-foreground-muted" aria-hidden="true" />
                    <dt className="sr-only">Outlets</dt>
                    <dd className="text-foreground">
                      <strong className="font-semibold tabular-nums">{pkg.outlets.length}</strong>{' '}
                      media outlets
                    </dd>
                  </div>
                )}
                {pkg.deliveryDaysMin !== null && pkg.deliveryDaysMax !== null && (
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-foreground-muted" aria-hidden="true" />
                    <dt className="sr-only">Delivery</dt>
                    <dd className="text-foreground tabular-nums">
                      {pkg.deliveryDaysMin}–{pkg.deliveryDaysMax} business days
                    </dd>
                  </div>
                )}
                {pkg.targetRegion && (
                  <div className="flex items-center gap-2">
                    <Tag className="w-4 h-4 text-foreground-muted" aria-hidden="true" />
                    <dt className="sr-only">Region</dt>
                    <dd className="text-foreground">{pkg.targetRegion}</dd>
                  </div>
                )}
              </dl>
            </header>

            {/* What's included */}
            {pkg.features.length > 0 && (
              <section aria-labelledby="whats-included">
                <h2
                  id="whats-included"
                  className="text-2xl font-semibold text-ink tracking-tight mb-4"
                  style={{ fontFamily: 'var(--font-display)' }}
                >
                  What&rsquo;s included
                </h2>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {pkg.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2.5 text-foreground">
                      <span
                        className="flex items-center justify-center w-5 h-5 rounded-full bg-green-light shrink-0 mt-0.5"
                        aria-hidden="true"
                      >
                        <Check className="w-3 h-3 text-green" />
                      </span>
                      <span className="text-sm leading-relaxed">{feature}</span>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {/* Outlet list */}
            <section aria-labelledby="outlets">
              <h2
                id="outlets"
                className="text-2xl font-semibold text-ink tracking-tight mb-2"
                style={{ fontFamily: 'var(--font-display)' }}
              >
                Where your release will be published
              </h2>

              {pkg.outlets.length === 0 ? (
                <p className="text-foreground-muted leading-relaxed">
                  This package doesn&rsquo;t include direct media placements. See the
                  included features above for what it covers.
                </p>
              ) : (
                <>
                  <p className="text-foreground-muted mb-4 leading-relaxed">
                    The exact outlets your release is submitted to. If any outlet
                    can&rsquo;t run your story, we replace it with one of equivalent
                    standing at no extra cost.
                  </p>

                  {pkg.outlets.some((o) => o.isVerified) && (
                    <p className="flex items-center gap-2 text-sm text-foreground-muted mb-6">
                      <BadgeCheck className="w-4 h-4 text-green shrink-0" aria-hidden="true" />
                      Outlets marked with this badge are part of the{' '}
                      <strong className="font-medium text-foreground">
                        PressCo Verified Media Network
                      </strong>
                      .
                    </p>
                  )}

                  <div className="space-y-6">
                    {[...byRegion.entries()].map(([region, outlets]) => (
                      <div key={region}>
                        <h3 className="text-xs font-semibold uppercase tracking-wide text-foreground-muted mb-2">
                          {region}
                          <span className="ml-2 font-normal normal-case tabular-nums">
                            ({outlets.length})
                          </span>
                        </h3>
                        <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                          {outlets.map((outlet) => (
                            <li
                              key={outlet.id}
                              className="flex items-center gap-2.5 px-3 py-2 rounded-lg border border-border bg-surface-raised text-sm text-foreground"
                            >
                              {outlet.logoUrl ? (
                                // eslint-disable-next-line @next/next/no-img-element -- admin-supplied URL, arbitrary host
                                <img
                                  src={outlet.logoUrl}
                                  alt=""
                                  className="w-5 h-5 rounded object-contain shrink-0"
                                />
                              ) : (
                                <span
                                  className="w-1.5 h-1.5 rounded-full bg-green shrink-0"
                                  aria-hidden="true"
                                />
                              )}
                              <span className="truncate">{outlet.name}</span>
                              {outlet.isVerified && (
                                <BadgeCheck
                                  className="w-3.5 h-3.5 text-green shrink-0 ml-auto"
                                  aria-label="PressCo Verified Media Network"
                                />
                              )}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </section>

            {pkg.guaranteeText && (
              <section
                aria-labelledby="guarantee"
                className="flex items-start gap-4 p-5 rounded-xl border border-green/20 bg-green-light/40"
              >
                <ShieldCheck className="w-6 h-6 text-green shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <h2 id="guarantee" className="text-base font-semibold text-ink mb-1">
                    Our guarantee
                  </h2>
                  <p className="text-sm text-foreground leading-relaxed">
                    {pkg.guaranteeText}
                  </p>
                </div>
              </section>
            )}
          </div>

          {/* ---------------------------------------------------------- */}
          {/* Sticky purchase panel                                      */}
          {/* ---------------------------------------------------------- */}
          {/* Price and CTA before the long outlet list on mobile. */}
          <aside className="lg:col-span-1 order-1 lg:order-2">
            <div className="lg:sticky lg:top-24 p-6 rounded-xl border border-border bg-surface-raised shadow-sm">
              <div className="mb-5">
                {pkg.discountedPriceCents ? (
                  <>
                    <div className="flex items-baseline gap-2 flex-wrap">
                      <span className="text-3xl font-bold text-ink tabular-nums">
                        {formatCurrency(pkg.discountedPriceCents, pkg.currency)}
                      </span>
                      <span className="text-base text-foreground-muted line-through tabular-nums">
                        {formatCurrency(pkg.priceCents, pkg.currency)}
                      </span>
                    </div>
                    {savings !== null && savings > 0 && (
                      <p className="mt-1 text-sm font-medium text-green">
                        You save {formatCurrency(savings, pkg.currency)}
                      </p>
                    )}
                  </>
                ) : (
                  <span className="text-3xl font-bold text-ink tabular-nums">
                    {formatCurrency(pkg.priceCents, pkg.currency)}
                  </span>
                )}
                {usdRate && pkg.currency === 'NGN' && (
                  <p className="text-sm text-foreground-muted tabular-nums">
                    ≈ {formatCurrency(
                      ngnCentsToUsdCents(pkg.discountedPriceCents ?? pkg.priceCents, usdRate),
                      'USD',
                      'en-US'
                    )}
                  </p>
                )}
                <p className="mt-1 text-sm text-foreground-muted">One-time payment</p>
              </div>

              <Link
                href={`/checkout/${pkg.slug}`}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 bg-accent text-ink text-sm font-medium rounded-lg hover:bg-accent/90 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
              >
                Order this package
                <ArrowRight className="w-4 h-4" aria-hidden="true" />
              </Link>

              <ul className="mt-5 space-y-2.5 text-sm text-foreground-muted">
                {pkg.outlets.length > 0 && (
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-green shrink-0" aria-hidden="true" />
                    {pkg.outlets.length} verified outlets
                  </li>
                )}
                {pkg.deliveryDaysMin !== null && pkg.deliveryDaysMax !== null && (
                  <li className="flex items-center gap-2">
                    <Check className="w-4 h-4 text-green shrink-0" aria-hidden="true" />
                    Delivered in {pkg.deliveryDaysMin}–{pkg.deliveryDaysMax} business days
                  </li>
                )}
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-green shrink-0" aria-hidden="true" />
                  Publication report with live links
                </li>
                <li className="flex items-center gap-2">
                  <Check className="w-4 h-4 text-green shrink-0" aria-hidden="true" />
                  Editorial review before submission
                </li>
              </ul>

              <p className="mt-5 pt-5 border-t border-border text-xs text-foreground-muted leading-relaxed">
                Questions before ordering?{' '}
                <Link href="/contact" className="text-green hover:underline">
                  Talk to our team
                </Link>
                .
              </p>
            </div>
          </aside>
        </div>

        {/* Related packages */}
        {related.length > 0 && (
          <section aria-labelledby="related" className="mt-16 lg:mt-24">
            <h2
              id="related"
              className="text-2xl font-semibold text-ink tracking-tight mb-6"
              style={{ fontFamily: 'var(--font-display)' }}
            >
              Other packages in {pkg.categoryName ?? 'this category'}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {related.map((p) => (
                <Link
                  key={p.id}
                  href={`/packages/${p.slug}`}
                  className="flex flex-col p-5 rounded-xl border border-border bg-surface-raised hover:border-green/30 hover:shadow-md transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
                >
                  <h3 className="font-semibold text-ink mb-1">{p.name}</h3>
                  <p className="text-sm text-foreground-muted flex-1 line-clamp-2 mb-3">
                    {p.description}
                  </p>
                  <span className="text-lg font-bold text-ink tabular-nums">
                    {formatCurrency(p.discountedPriceCents ?? p.priceCents, p.currency)}
                  </span>
                  {usdRate && p.currency === 'NGN' && (
                    <span className="text-xs text-foreground-muted tabular-nums">
                      ≈ {formatCurrency(
                        ngnCentsToUsdCents(p.discountedPriceCents ?? p.priceCents, usdRate),
                        'USD',
                        'en-US'
                      )}
                    </span>
                  )}
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  )
}

import type { Metadata } from 'next'
import Link from 'next/link'
import { ArrowRight, Filter, PackageSearch } from 'lucide-react'
import { EmptyState } from '@/components/ui/empty-state'
import { getCategoriesWithPackages, getPackages } from '@/lib/dal/packages'
import { getUsdToNgnRate, ngnCentsToUsdCents } from '@/lib/currency/exchange-rate'
import { formatCurrency } from '@/lib/utils'

export const metadata: Metadata = {
  title: 'Packages',
  description:
    'Browse PR distribution packages for Nigerian, African, and international media. Find the right package for your industry, budget, and goals.',
}

type SearchParams = Promise<Record<string, string | string[] | undefined>>

export default async function PackagesPage({
  searchParams,
}: {
  searchParams: SearchParams
}) {
  const params = await searchParams
  const raw = Array.isArray(params.category) ? params.category[0] : params.category
  const activeCategory = raw ?? 'all'

  // Only active, non-archived packages reach the public catalogue.
  const [items, categories, usdRate] = await Promise.all([
    getPackages({ categorySlug: activeCategory, sort: 'price_asc' }),
    getCategoriesWithPackages(),
    getUsdToNgnRate(),
  ])

  const filters = [{ id: 'all', name: 'All Packages', slug: 'all' }, ...categories]

  return (
    <>
      {/* Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <div className="max-w-3xl">
          <h1
            className="text-4xl lg:text-5xl font-bold text-ink tracking-tight leading-tight mb-6"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            Packages
          </h1>
          <p className="text-lg text-foreground-muted leading-relaxed">
            Choose a package tailored to your region, industry, and budget. Every package
            lists the exact outlets your release will be submitted to.
          </p>
        </div>
      </section>

      {/* Category filters */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
        <nav aria-label="Filter packages by category">
          <ul className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-hide">
            <li className="shrink-0">
              <Filter className="w-4 h-4 text-foreground-muted" aria-hidden="true" />
            </li>
            {filters.map((cat) => {
              const isActive = cat.slug === activeCategory
              return (
                <li key={cat.id} className="shrink-0">
                  <Link
                    href={cat.slug === 'all' ? '/packages' : `/packages?category=${cat.slug}`}
                    aria-current={isActive ? 'page' : undefined}
                    className={`inline-block px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${
                      isActive
                        ? 'bg-ink text-paper'
                        : 'bg-surface-muted text-foreground-muted hover:text-foreground hover:bg-surface-muted/80'
                    }`}
                  >
                    {cat.name}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>
      </section>

      {/* Packages grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 lg:pb-24">
        {items.length === 0 ? (
          <div className="rounded-xl border border-border bg-surface-raised">
            <EmptyState
              icon={PackageSearch}
              title="No packages in this category yet"
              description="Try another category, or get in touch and we'll put together something bespoke."
              action={
                <Link
                  href="/packages"
                  className="inline-flex items-center px-4 py-2 text-sm font-medium text-foreground-muted border border-border rounded-lg hover:bg-surface-muted transition-colors"
                >
                  View all packages
                </Link>
              }
            />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {items.map((pkg) => (
              <div
                key={pkg.id}
                className={`flex flex-col p-6 rounded-xl border bg-surface-raised transition-all duration-300 hover:shadow-md ${
                  pkg.isFeatured
                    ? 'border-green/40 ring-1 ring-green/20'
                    : 'border-border hover:border-green/20'
                }`}
              >
                {pkg.isFeatured && (
                  <div className="inline-flex self-start items-center gap-1 px-2.5 py-0.5 rounded-full bg-green/10 border border-green/20 text-green text-xs font-medium mb-3">
                    Popular
                  </div>
                )}

                <h2 className="text-lg font-semibold text-ink mb-1">{pkg.name}</h2>
                {pkg.description && (
                  <p className="text-sm text-foreground-muted mb-4 flex-1 leading-relaxed">
                    {pkg.description}
                  </p>
                )}

                {/* Price */}
                <div className="mb-4">
                  {pkg.discountedPriceCents ? (
                    <div className="flex items-baseline gap-2">
                      <span className="text-2xl font-bold text-ink tabular-nums">
                        {formatCurrency(pkg.discountedPriceCents, pkg.currency)}
                      </span>
                      <span className="text-sm text-foreground-muted line-through tabular-nums">
                        {formatCurrency(pkg.priceCents, pkg.currency)}
                      </span>
                    </div>
                  ) : (
                    <span className="text-2xl font-bold text-ink tabular-nums">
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
                  <p className="text-xs text-foreground-muted mt-1">
                    {pkg.deliveryDaysMin !== null && pkg.deliveryDaysMax !== null && (
                      <>
                        {pkg.deliveryDaysMin}-{pkg.deliveryDaysMax} business days
                      </>
                    )}
                    {pkg.outletCount > 0 && ` · ${pkg.outletCount} outlets`}
                  </p>
                </div>

                {/* Features */}
                {pkg.features.length > 0 && (
                  <ul className="space-y-2 mb-6">
                    {pkg.features.map((feature) => (
                      <li
                        key={feature}
                        className="flex items-start gap-2 text-sm text-foreground-muted"
                      >
                        <span
                          className="w-1.5 h-1.5 rounded-full bg-green mt-1.5 shrink-0"
                          aria-hidden="true"
                        />
                        {feature}
                      </li>
                    ))}
                  </ul>
                )}

                {/* CTA */}
                <Link
                  href={`/packages/${pkg.slug}`}
                  className={`mt-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium rounded-lg transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 ${
                    pkg.isFeatured
                      ? 'bg-accent text-ink hover:bg-accent/90'
                      : 'bg-surface-muted text-foreground hover:bg-accent hover:text-ink'
                  }`}
                >
                  Select Package
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  )
}

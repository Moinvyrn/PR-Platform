import type { Metadata } from 'next'
import Link from 'next/link'
import { Package, Plus, Star } from 'lucide-react'
import { PageHeader } from '@/components/shell/page-header'
import { EmptyState } from '@/components/ui/empty-state'
import { requirePermission } from '@/lib/auth/dal'
import {
  getCategories,
  getPackageCounts,
  getPackages,
  type PackageSort,
  type PackageStatusFilter,
} from '@/lib/dal/packages'
import { getUsdToNgnRate, ngnCentsToUsdCents } from '@/lib/currency/exchange-rate'
import { formatCurrency } from '@/lib/utils'
import { PackageFilters } from '@/components/admin/packages/package-filters'
import { PackageRowActions } from '@/components/admin/packages/package-row-actions'

export const metadata: Metadata = {
  title: 'Packages',
  description: 'Create, edit, and archive publication packages.',
}

const STATUSES: PackageStatusFilter[] = ['active', 'inactive', 'archived', 'all']
const SORTS: PackageSort[] = ['name', 'price_asc', 'price_desc', 'newest']

type SearchParams = Promise<Record<string, string | string[] | undefined>>

/** Narrow an untrusted query value to a known union member. */
function pick<T extends string>(
  value: string | string[] | undefined,
  allowed: readonly T[],
  fallback: T
): T {
  const raw = Array.isArray(value) ? value[0] : value
  return allowed.includes(raw as T) ? (raw as T) : fallback
}

export default async function AdminPackagesPage({
  searchParams,
}: {
  searchParams: SearchParams
}) {
  await requirePermission('package.manage')

  const params = await searchParams
  const search = (Array.isArray(params.q) ? params.q[0] : params.q) ?? ''
  const category = (Array.isArray(params.category) ? params.category[0] : params.category) ?? 'all'
  const status = pick(params.status, STATUSES, 'active')
  const sort = pick(params.sort, SORTS, 'name')

  const [rows, categories, counts, usdRate] = await Promise.all([
    getPackages({ search, categorySlug: category, status, sort, includeArchived: true }),
    getCategories(),
    getPackageCounts(),
    getUsdToNgnRate(),
  ])

  const isFiltered = search.trim() !== '' || category !== 'all' || status !== 'active'

  return (
    <div className="space-y-8">
      <PageHeader
        title="Packages"
        subtitle="Create, edit, and archive the packages customers can buy."
        actions={
          <Link
            href="/admin/packages/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-accent text-ink text-sm font-semibold rounded-lg shadow-sm hover:bg-accent/90 hover:shadow transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <Plus className="w-4 h-4" />
            New package
          </Link>
        }
      />

      <dl className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total', value: counts.total },
          { label: 'Live', value: counts.active },
          { label: 'Hidden', value: counts.inactive },
          { label: 'Archived', value: counts.archived },
        ].map((stat) => (
          <div
            key={stat.label}
            className="flex flex-col p-4 rounded-xl border border-border bg-surface-raised shadow-xs"
          >
            <dt className="text-sm text-foreground-muted">{stat.label}</dt>
            <dd className="text-[26px] leading-tight font-semibold text-ink tabular-nums mt-1">
              {stat.value}
            </dd>
          </div>
        ))}
      </dl>

      <PackageFilters
        categories={categories}
        search={search}
        category={category}
        status={status}
        sort={sort}
      />

      {rows.length === 0 ? (
        <div className="rounded-xl border border-border bg-surface-raised">
          <EmptyState
            icon={Package}
            title={isFiltered ? 'No packages match these filters' : 'No packages yet'}
            description={
              isFiltered
                ? 'Try a different search term, category, or status.'
                : 'Create your first package to make it available to customers.'
            }
            action={
              isFiltered ? (
                <Link
                  href="/admin/packages"
                  className="inline-flex items-center px-4 py-2 text-sm font-medium text-foreground-muted border border-border rounded-lg hover:bg-surface-muted transition-colors"
                >
                  Clear filters
                </Link>
              ) : (
                <Link
                  href="/admin/packages/new"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-accent text-ink text-sm font-medium rounded-lg hover:bg-accent/90 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  New package
                </Link>
              )
            }
          />
        </div>
      ) : (
        <>
        {/* Mobile — stacked cards. A six-column table is unusable on a phone. */}
        <ul className="md:hidden space-y-3">
          {rows.map((pkg) => (
            <li
              key={pkg.id}
              className="p-4 rounded-xl border border-border bg-surface-raised"
            >
              <div className="flex items-start justify-between gap-3 mb-2">
                <div className="flex items-start gap-2 min-w-0">
                  {pkg.isFeatured && (
                    <Star
                      className="w-4 h-4 text-green fill-green shrink-0 mt-0.5"
                      aria-label="Marked popular"
                    />
                  )}
                  <div className="min-w-0">
                    <Link
                      href={`/admin/packages/${pkg.id}/edit`}
                      className="font-medium text-ink hover:text-green transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 rounded-sm"
                    >
                      {pkg.name}
                    </Link>
                    <p className="text-xs text-foreground-muted font-mono truncate">
                      /{pkg.slug}
                    </p>
                  </div>
                </div>
                <StatusPill pkg={pkg} />
              </div>

              <dl className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-sm mt-3">
                <div className="col-span-2 flex justify-between gap-3">
                  <dt className="text-foreground-muted">Category</dt>
                  <dd className="text-foreground truncate">
                    {pkg.categoryName ?? 'Uncategorised'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-foreground-muted">Outlets</dt>
                  <dd className="text-foreground tabular-nums">{pkg.outletCount}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-foreground-muted">Price</dt>
                  <dd className="font-medium text-ink tabular-nums">
                    {formatCurrency(
                      pkg.discountedPriceCents ?? pkg.priceCents,
                      pkg.currency
                    )}
                    {usdRate && pkg.currency === 'NGN' && (
                      <span className="block text-xs text-foreground-muted font-normal">
                        ≈ {formatCurrency(
                          ngnCentsToUsdCents(pkg.discountedPriceCents ?? pkg.priceCents, usdRate),
                          'USD',
                          'en-US'
                        )}
                      </span>
                    )}
                  </dd>
                </div>
              </dl>

              <div className="flex justify-end mt-3 pt-3 border-t border-border">
                <PackageRowActions
                  id={pkg.id}
                  name={pkg.name}
                  isActive={pkg.isActive}
                  isFeatured={pkg.isFeatured}
                  isArchived={pkg.deletedAt !== null}
                />
              </div>
            </li>
          ))}
        </ul>

        <div className="hidden md:block rounded-xl border border-border bg-surface-raised shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <caption className="sr-only">
                Packages, showing price, category, outlet count, and status.
              </caption>
              <thead>
                <tr className="border-b border-border bg-surface-muted/40 text-left">
                  <th scope="col" className="px-4 py-3 font-medium text-xs uppercase tracking-wide text-foreground-muted">Package</th>
                  <th scope="col" className="px-4 py-3 font-medium text-xs uppercase tracking-wide text-foreground-muted">Category</th>
                  <th scope="col" className="px-4 py-3 font-medium text-xs uppercase tracking-wide text-foreground-muted text-right">Price</th>
                  <th scope="col" className="px-4 py-3 font-medium text-xs uppercase tracking-wide text-foreground-muted text-right">Outlets</th>
                  <th scope="col" className="px-4 py-3 font-medium text-xs uppercase tracking-wide text-foreground-muted">Status</th>
                  <th scope="col" className="px-4 py-3 font-medium text-foreground-muted text-right">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {rows.map((pkg) => (
                  <tr
                    key={pkg.id}
                    className="border-b border-border last:border-0 hover:bg-surface-muted/30 transition-colors"
                  >
                    <td className="px-4 py-3 align-top">
                      <div className="flex items-start gap-2">
                        {pkg.isFeatured && (
                          <Star
                            className="w-4 h-4 text-green fill-green shrink-0 mt-0.5"
                            aria-label="Marked popular"
                          />
                        )}
                        <div className="min-w-0">
                          <Link
                            href={`/admin/packages/${pkg.id}/edit`}
                            className="font-medium text-ink hover:text-green transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 rounded-sm"
                          >
                            {pkg.name}
                          </Link>
                          <p className="text-xs text-foreground-muted font-mono mt-0.5">
                            /{pkg.slug}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 align-top text-foreground-muted">
                      {pkg.categoryName ?? <span className="italic">Uncategorised</span>}
                    </td>
                    <td className="px-4 py-3 align-top text-right tabular-nums">
                      {pkg.discountedPriceCents ? (
                        <div>
                          <span className="font-medium text-ink">
                            {formatCurrency(pkg.discountedPriceCents, pkg.currency)}
                          </span>
                          <span className="block text-xs text-foreground-muted line-through">
                            {formatCurrency(pkg.priceCents, pkg.currency)}
                          </span>
                        </div>
                      ) : (
                        <span className="font-medium text-ink">
                          {formatCurrency(pkg.priceCents, pkg.currency)}
                        </span>
                      )}
                      {usdRate && pkg.currency === 'NGN' && (
                        <span className="block text-xs text-foreground-muted">
                          ≈ {formatCurrency(
                            ngnCentsToUsdCents(pkg.discountedPriceCents ?? pkg.priceCents, usdRate),
                            'USD',
                            'en-US'
                          )}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 align-top text-right tabular-nums text-foreground-muted">
                      {pkg.outletCount}
                    </td>
                    <td className="px-4 py-3 align-top">
                      <StatusPill pkg={pkg} />
                    </td>
                    <td className="px-4 py-3 align-top text-right">
                      <PackageRowActions
                        id={pkg.id}
                        name={pkg.name}
                        isActive={pkg.isActive}
                        isFeatured={pkg.isFeatured}
                        isArchived={pkg.deletedAt !== null}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        </>
      )}
    </div>
  )
}

function StatusPill({
  pkg,
}: {
  pkg: { isActive: boolean; deletedAt: Date | null }
}) {
  if (pkg.deletedAt) {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-surface-muted border border-border text-foreground-muted text-xs font-medium">
        Archived
      </span>
    )
  }
  if (!pkg.isActive) {
    return (
      <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-orange-50 border border-orange-200 text-orange-700 text-xs font-medium">
        Hidden
      </span>
    )
  }
  return (
    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-green-light border border-green/20 text-green text-xs font-medium">
      Live
    </span>
  )
}

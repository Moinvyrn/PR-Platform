import type { Metadata } from 'next'
import Link from 'next/link'
import { BadgeCheck, Globe2, Plus } from 'lucide-react'
import { PageHeader } from '@/components/shell/page-header'
import { EmptyState } from '@/components/ui/empty-state'
import { requirePermission } from '@/lib/auth/dal'
import { getMediaPlatforms, getMediaPlatformCounts } from '@/lib/dal/packages'
import { MediaPlatformFilters } from '@/components/admin/media-platforms/media-platform-filters'
import { MediaPlatformRowActions } from '@/components/admin/media-platforms/media-platform-row-actions'
import { CategoryBulkToggle } from '@/components/admin/media-platforms/category-bulk-toggle'

export const metadata: Metadata = {
  title: 'Media Platforms',
  description: 'Manage the outlet roster packages draw from.',
}

type StatusFilter = 'active' | 'inactive' | 'all'
const STATUSES: StatusFilter[] = ['active', 'inactive', 'all']

type SearchParams = Promise<Record<string, string | string[] | undefined>>

function pick<T extends string>(value: string | string[] | undefined, allowed: readonly T[], fallback: T): T {
  const raw = Array.isArray(value) ? value[0] : value
  return allowed.includes(raw as T) ? (raw as T) : fallback
}

export default async function AdminMediaPlatformsPage({
  searchParams,
}: {
  searchParams: SearchParams
}) {
  await requirePermission('media_platform.manage')

  const params = await searchParams
  const search = (Array.isArray(params.q) ? params.q[0] : params.q) ?? ''
  const region = (Array.isArray(params.region) ? params.region[0] : params.region) ?? 'all'
  const category = (Array.isArray(params.category) ? params.category[0] : params.category) ?? 'all'
  const status = pick(params.status, STATUSES, 'active')

  const [allPlatforms, counts] = await Promise.all([
    getMediaPlatforms(),
    getMediaPlatformCounts(),
  ])

  const regions = [...new Set(allPlatforms.map((p) => p.region).filter((r): r is string => Boolean(r)))].sort()
  const categories = [...new Set(allPlatforms.map((p) => p.category).filter((c): c is string => Boolean(c)))].sort()

  const filtered = allPlatforms.filter((p) => {
    if (status === 'active' && !p.isActive) return false
    if (status === 'inactive' && p.isActive) return false
    if (region !== 'all' && p.region !== region) return false
    if (category !== 'all' && p.category !== category) return false
    if (search.trim() && !p.name.toLowerCase().includes(search.trim().toLowerCase())) return false
    return true
  })

  const isFiltered = search.trim() !== '' || region !== 'all' || category !== 'all' || status !== 'active'

  // Group for display so each category's bulk toggle sits right above its outlets.
  const byCategory = new Map<string, typeof filtered>()
  for (const p of filtered) {
    const key = p.category ?? 'Uncategorised'
    const list = byCategory.get(key)
    if (list) list.push(p)
    else byCategory.set(key, [p])
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Media Platforms"
        subtitle="The outlet roster packages draw from — activate, deactivate, and manage details."
        actions={
          <Link
            href="/admin/media-platforms/new"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-accent text-ink text-sm font-semibold rounded-lg shadow-sm hover:bg-accent/90 hover:shadow transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          >
            <Plus className="w-4 h-4" />
            Add outlet
          </Link>
        }
      />

      <dl className="grid grid-cols-3 gap-4">
        {[
          { label: 'Total', value: counts.total },
          { label: 'Active', value: counts.active },
          { label: 'Inactive', value: counts.inactive },
        ].map((stat) => (
          <div key={stat.label} className="flex flex-col p-4 rounded-xl border border-border bg-surface-raised shadow-xs">
            <dt className="text-sm text-foreground-muted">{stat.label}</dt>
            <dd className="text-[26px] leading-tight font-semibold text-ink tabular-nums mt-1">{stat.value}</dd>
          </div>
        ))}
      </dl>

      <MediaPlatformFilters
        regions={regions}
        categories={categories}
        search={search}
        region={region}
        category={category}
        status={status}
      />

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-border bg-surface-raised">
          <EmptyState
            icon={Globe2}
            title={isFiltered ? 'No outlets match these filters' : 'No outlets yet'}
            description={
              isFiltered
                ? 'Try a different search term, region, category, or status.'
                : 'Add your first media outlet to start building packages.'
            }
            action={
              isFiltered ? (
                <Link
                  href="/admin/media-platforms"
                  className="inline-flex items-center px-4 py-2 text-sm font-medium text-foreground-muted border border-border rounded-lg hover:bg-surface-muted transition-colors"
                >
                  Clear filters
                </Link>
              ) : (
                <Link
                  href="/admin/media-platforms/new"
                  className="inline-flex items-center gap-2 px-4 py-2 bg-accent text-ink text-sm font-medium rounded-lg hover:bg-accent/90 transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  Add outlet
                </Link>
              )
            }
          />
        </div>
      ) : (
        <div className="space-y-6">
          {[...byCategory.entries()].map(([cat, outlets]) => (
            <div key={cat} className="rounded-xl border border-border bg-surface-raised shadow-xs overflow-hidden">
              <div className="flex items-center justify-between gap-4 px-4 py-3 border-b border-border bg-surface-muted/40">
                <h2 className="text-sm font-semibold text-ink">
                  {cat} <span className="font-normal text-foreground-muted">({outlets.length})</span>
                </h2>
                <div className="flex items-center gap-3">
                  <CategoryBulkToggle category={cat} activate={true} />
                  <span className="text-border">·</span>
                  <CategoryBulkToggle category={cat} activate={false} />
                </div>
              </div>
              <ul className="divide-y divide-border">
                {outlets.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-4 px-4 py-2.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-sm text-foreground truncate">{p.name}</span>
                      {p.region && (
                        <span className="text-xs text-foreground-muted shrink-0">{p.region}</span>
                      )}
                      {p.isVerified && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-green-light border border-green/20 text-green text-xs font-medium shrink-0">
                          <BadgeCheck className="w-3 h-3" aria-hidden="true" />
                          Verified
                        </span>
                      )}
                      {!p.isActive && (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-surface-muted border border-border text-foreground-muted text-xs font-medium shrink-0">
                          Inactive
                        </span>
                      )}
                    </div>
                    <MediaPlatformRowActions
                      id={p.id}
                      name={p.name}
                      isActive={p.isActive}
                      isVerified={p.isVerified}
                    />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

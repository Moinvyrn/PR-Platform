'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Search, X } from 'lucide-react'
import type {
  CategoryOption,
  PackageSort,
  PackageStatusFilter,
} from '@/lib/dal/packages'

type Props = {
  categories: CategoryOption[]
  search: string
  category: string
  status: PackageStatusFilter
  sort: PackageSort
}

const STATUS_LABELS: Record<PackageStatusFilter, string> = {
  active: 'Live',
  inactive: 'Hidden',
  archived: 'Archived',
  all: 'All',
}

const SORT_LABELS: Record<PackageSort, string> = {
  name: 'Name (A–Z)',
  price_asc: 'Price (low to high)',
  price_desc: 'Price (high to low)',
  newest: 'Newest first',
}

/**
 * List filters. State lives in the URL (blueprint Section 12.1) so filtered
 * views are shareable, survive reload, and work with browser back/forward.
 */
export function PackageFilters({ categories, search, category, status, sort }: Props) {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const [isPending, startTransition] = useTransition()

  const [term, setTerm] = useState(search)
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Resync the input when the URL changes from outside (back/forward). Adjusting
  // state during render is React's recommended alternative to a sync effect.
  const [lastSearch, setLastSearch] = useState(search)
  if (lastSearch !== search) {
    setLastSearch(search)
    setTerm(search)
  }

  function commit(next: Record<string, string>) {
    const params = new URLSearchParams(searchParams.toString())

    for (const [key, value] of Object.entries(next)) {
      // Defaults stay out of the URL so shared links carry only real intent.
      if (
        value === '' ||
        (key === 'category' && value === 'all') ||
        (key === 'status' && value === 'active') ||
        (key === 'sort' && value === 'name')
      ) {
        params.delete(key)
      } else {
        params.set(key, value)
      }
    }

    const query = params.toString()
    startTransition(() => router.replace(query ? `${pathname}?${query}` : pathname))
  }

  function onSearchChange(value: string) {
    setTerm(value)
    if (debounceRef.current) clearTimeout(debounceRef.current)
    debounceRef.current = setTimeout(() => commit({ q: value.trim() }), 300)
  }

  useEffect(
    () => () => {
      if (debounceRef.current) clearTimeout(debounceRef.current)
    },
    []
  )

  const hasFilters = search !== '' || category !== 'all' || status !== 'active' || sort !== 'name'

  return (
    <div
      className="flex flex-col lg:flex-row lg:items-end gap-4"
      data-pending={isPending ? '' : undefined}
    >
      <div className="flex-1 min-w-0">
        <label htmlFor="package-search" className="block text-sm font-medium text-foreground mb-1.5">
          Search
        </label>
        <div className="relative">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-foreground-muted pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="package-search"
            type="search"
            value={term}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search by name, slug, or description"
            className="w-full pl-9 pr-3 py-2 text-sm rounded-lg border border-border bg-surface-raised text-foreground placeholder:text-foreground-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
          />
        </div>
      </div>

      <div>
        <label htmlFor="package-category" className="block text-sm font-medium text-foreground mb-1.5">
          Category
        </label>
        <select
          id="package-category"
          value={category}
          onChange={(e) => commit({ category: e.target.value })}
          className="w-full lg:w-48 px-3 py-2 text-sm rounded-lg border border-border bg-surface-raised text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <option value="all">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="package-status" className="block text-sm font-medium text-foreground mb-1.5">
          Status
        </label>
        <select
          id="package-status"
          value={status}
          onChange={(e) => commit({ status: e.target.value })}
          className="w-full lg:w-36 px-3 py-2 text-sm rounded-lg border border-border bg-surface-raised text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          {(Object.keys(STATUS_LABELS) as PackageStatusFilter[]).map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="package-sort" className="block text-sm font-medium text-foreground mb-1.5">
          Sort
        </label>
        <select
          id="package-sort"
          value={sort}
          onChange={(e) => commit({ sort: e.target.value })}
          className="w-full lg:w-48 px-3 py-2 text-sm rounded-lg border border-border bg-surface-raised text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          {(Object.keys(SORT_LABELS) as PackageSort[]).map((s) => (
            <option key={s} value={s}>
              {SORT_LABELS[s]}
            </option>
          ))}
        </select>
      </div>

      {hasFilters && (
        <button
          type="button"
          onClick={() => {
            setTerm('')
            startTransition(() => router.replace(pathname))
          }}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-sm text-foreground-muted hover:text-foreground border border-border rounded-lg hover:bg-surface-muted transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2"
        >
          <X className="w-4 h-4" />
          Clear
        </button>
      )}
    </div>
  )
}
